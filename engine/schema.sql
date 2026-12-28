create schema if not exists fm;
create table fm.config(key text primary key, val text not null);
insert into fm.config values ('secret', md5(gen_random_uuid()::text)||md5(gen_random_uuid()::text)),
 ('round_s','600'),('bits','25'),('cap','100'),('cap_foreman','200'),('min_usd','20'),('foreman_mint',''),('foreman_min','0'),('pot_base',''),('payouts','off'),('cron',md5(gen_random_uuid()::text)||md5(gen_random_uuid()::text)),('fn_url','');
create table fm.hits(wallet text, minute bigint, k int not null default 1, primary key(wallet,minute));
create table fm.sessions(hash bytea primary key, wallet text not null, exp timestamptz not null);
create table fm.login_used(nonce text primary key, at timestamptz not null default now());
create table fm.mines(mint text primary key, symbol text, name text, image text, decimals int not null default 6, opened_by text, opened_at timestamptz not null default now(), pot_address text, pot_lamports bigint, pot_at timestamptz, hidden boolean not null default false);
create table fm.rounds(mint text references fm.mines, n bigint, need numeric not null, price numeric not null, settled_at timestamptz, miners int, shares int, primary key(mint,n));
create table fm.entries(mint text, n bigint, wallet text, start_amt numeric not null, start_fm numeric not null default 0, accounts text[] not null, fm_accounts text[] not null default '{}',
  cap int not null, nonces text[] not null default '{}', proofs int not null default 0, last_at timestamptz, end_amt numeric, status text not null default 'open', shares int not null default 0,
  primary key(mint,n,wallet), foreign key(mint,n) references fm.rounds);
create index on fm.entries(n) where status='open';
create index on fm.rounds(n) where settled_at is null;
create function fm.now() returns timestamptz language sql volatile as $$ select clock_timestamp() $$;
create function fm.cfg(k text) returns text language sql stable as $$ select val from fm.config where key=k $$;
create function fm.cur() returns bigint language sql volatile as $$ select floor(extract(epoch from fm.now())/fm.cfg('round_s')::int)::bigint $$;
create function fm.ends(p_n bigint) returns timestamptz language sql stable as $$ select to_timestamp((p_n+1)*fm.cfg('round_s')::int) $$;
create function fm.who(p_token text) returns text language sql volatile as $$ select wallet from fm.sessions where hash=sha256(convert_to(p_token,'utf8')) and exp>fm.now() $$;
create function fm.prefix(p_mint text,p_wallet text,p_n bigint) returns bytea language sql stable as
$$ select sha256(convert_to(fm.cfg('secret')||'|'||p_mint||'|'||p_wallet||'|'||p_n||'|'||fm.cfg('secret'),'utf8')) $$;
create function public.fm_job(p_token text,p_mint text) returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare w text:=fm.who(p_token); c bigint:=fm.cur(); e fm.entries;
begin
  if w is null then return jsonb_build_object('error','login'); end if;
  if not exists(select 1 from fm.mines where mint=p_mint) then return jsonb_build_object('error','no_mine'); end if;
  select * into e from fm.entries where mint=p_mint and n=c and wallet=w;
  return jsonb_build_object('round',c,'ends',extract(epoch from fm.ends(c)),'now',extract(epoch from fm.now()),'prefix',encode(fm.prefix(p_mint,w,c),'hex'),
    'bits',fm.cfg('bits')::int,'entered',e.wallet is not null,'cap',coalesce(e.cap,fm.cfg('cap')::int),'proofs',coalesce(e.proofs,0));
end $$;
create function public.fm_submit(p_token text,p_mint text,p_round bigint,p_nonces text[]) returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare w text:=fm.who(p_token); c bigint:=fm.cur(); e fm.entries; pre bytea; x text; lim bigint; good text[]:='{}'; bad int:=0; dup int:=0;
begin
  if w is null then return jsonb_build_object('error','login'); end if;
  if cardinality(p_nonces) is null or cardinality(p_nonces)>64 then return jsonb_build_object('error','batch'); end if;
  if p_round<>c and not (p_round=c-1 and fm.now()<fm.ends(p_round)+interval '10 seconds') then return jsonb_build_object('error','round_over','round',c); end if;
  select * into e from fm.entries where mint=p_mint and n=p_round and wallet=w for update;
  if not found then return jsonb_build_object('error','not_entered'); end if;
  if e.status<>'open' then return jsonb_build_object('error','round_over','round',c); end if;
  pre:=fm.prefix(p_mint,w,p_round); lim:=1::bigint<<(32-fm.cfg('bits')::int);
  foreach x in array p_nonces loop
    exit when e.proofs+cardinality(good)>=e.cap;
    if x is null or x !~ '^[0-9a-f]{16}$' then bad:=bad+1; continue; end if;
    if x=any(e.nonces) or x=any(good) then dup:=dup+1; continue; end if;
    if ('x'||substr(encode(sha256(pre||decode(x,'hex')),'hex'),1,8))::bit(32)::bigint < lim then good:=good||x; else bad:=bad+1; end if;
  end loop;
  update fm.entries set nonces=nonces||good, proofs=proofs+cardinality(good), last_at=fm.now() where mint=p_mint and n=p_round and wallet=w;
  return jsonb_build_object('accepted',cardinality(good),'bad',bad,'reused',dup,'proofs',e.proofs+cardinality(good),'cap',e.cap);
end $$;
create function public.fm_login(p_wallet text,p_nonce text,p_token text) returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
  delete from fm.login_used where at<fm.now()-interval '1 hour'; delete from fm.sessions where exp<fm.now();
  insert into fm.login_used values(p_nonce,fm.now()) on conflict do nothing; if not found then return false; end if;
  insert into fm.sessions values(sha256(convert_to(p_token,'utf8')),p_wallet,fm.now()+interval '7 days'); return true;
end $$;
create function public.fm_hit(p_wallet text,p_max int) returns boolean language plpgsql volatile security definer set search_path='' as $$
declare c int; m bigint:=floor(extract(epoch from fm.now())/60);
begin delete from fm.hits where minute<m-5; insert into fm.hits(wallet,minute) values(p_wallet,m) on conflict(wallet,minute) do update set k=fm.hits.k+1 returning k into c; return c<=p_max; end $$;
create function public.fm_cron_ok(p_key text) returns boolean language sql stable security definer set search_path='' as $$ select p_key=fm.cfg('cron') $$;
create function public.fm_pots(p_set jsonb default null) returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
  if p_set is not null then update fm.mines m set pot_address=x.a,pot_lamports=x.l,pot_at=fm.now() from jsonb_to_recordset(p_set) as x(m text,a text,l bigint) where m.mint=x.m; return null; end if;
  if fm.cfg('pot_base')='' then return jsonb_build_object('base','','mines','[]'::jsonb); end if;
  return jsonb_build_object('base',fm.cfg('pot_base'),'mines',(select coalesce(jsonb_agg(mint),'[]') from (select mint from fm.mines where pot_at is null or pot_at<fm.now()-interval '3 minutes' order by pot_at nulls first limit 100) q)); end $$;
create function fm.pulse() returns void language plpgsql security definer set search_path='' as $$
begin if fm.cfg('fn_url')<>'' and (exists(select 1 from fm.rounds where settled_at is null and fm.ends(n)+interval '10 seconds'<=fm.now())
   or (fm.cfg('pot_base')<>'' and exists(select 1 from fm.mines where pot_at is null or pot_at<fm.now()-interval '3 minutes'))) then
  perform net.http_post(url:=fm.cfg('fn_url')||'/tick',headers:=jsonb_build_object('content-type','application/json','x-cron',fm.cfg('cron')),body:='{}'::jsonb,timeout_milliseconds:=25000); end if; end $$;
create function public.fm_ctx(p_token text,p_mint text) returns jsonb language sql volatile security definer set search_path='' as $$
  select jsonb_build_object('wallet',fm.who(p_token),'round',fm.cur(),'mine',(select to_jsonb(m) from fm.mines m where mint=p_mint),
   'rate',(select jsonb_build_object('need',need,'price',price) from fm.rounds where mint=p_mint and n=fm.cur()),
   'min_usd',fm.cfg('min_usd')::numeric,'foreman_mint',fm.cfg('foreman_mint')) $$;
create function public.fm_open(p_mint text,p_symbol text,p_name text,p_image text,p_dec int,p_by text) returns boolean language plpgsql volatile security definer set search_path='' as $$
begin insert into fm.mines(mint,symbol,name,image,decimals,opened_by,opened_at) values(p_mint,p_symbol,p_name,p_image,p_dec,p_by,fm.now()) on conflict do nothing; return found; end $$;
create function public.fm_enter(p_mint text,p_wallet text,p_round bigint,p_need numeric,p_price numeric,p_amt numeric,p_acc text[],p_fm numeric,p_fmacc text[]) returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare r fm.rounds; k int;
begin
  if p_round<>fm.cur() then return jsonb_build_object('error','round_over'); end if;
  insert into fm.rounds(mint,n,need,price) values(p_mint,p_round,p_need,p_price) on conflict do nothing;
  select * into r from fm.rounds where mint=p_mint and n=p_round;
  if p_amt<r.need then return jsonb_build_object('error','too_small','need',r.need,'have',p_amt); end if;
  k:=case when fm.cfg('foreman_mint')<>'' and p_fm>0 and p_fm>=fm.cfg('foreman_min')::numeric then fm.cfg('cap_foreman')::int else fm.cfg('cap')::int end;
  insert into fm.entries(mint,n,wallet,start_amt,start_fm,accounts,fm_accounts,cap) values(p_mint,p_round,p_wallet,p_amt,p_fm,p_acc,p_fmacc,k) on conflict do nothing;
  return jsonb_build_object('ok',true,'cap',k,'need',r.need);
end $$;
create function public.fm_due() returns jsonb language sql volatile security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('mint',r.mint,'n',r.n,'price',r.price,'need',r.need,'foreman_mint',fm.cfg('foreman_mint'),'min_usd',fm.cfg('min_usd')::numeric,
    'entries',(select coalesce(jsonb_agg(jsonb_build_object('w',wallet,'a',accounts,'f',fm_accounts,'s',start_fm::text)),'[]') from fm.entries e where e.mint=r.mint and e.n=r.n and proofs>0))),'[]')
  from (select * from fm.rounds where settled_at is null and fm.ends(n)+interval '10 seconds'<=fm.now() order by n limit 20) r $$;
create function public.fm_settle(p_mint text,p_n bigint,p_end jsonb,p_need numeric,p_price numeric) returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare r fm.rounds; c int:=fm.cfg('cap')::int; out_ jsonb;
begin
  select * into r from fm.rounds where mint=p_mint and n=p_n for update;
  if not found or r.settled_at is not null then return jsonb_build_object('error','already'); end if;
  if fm.now()<fm.ends(p_n)+interval '10 seconds' then return jsonb_build_object('error','early'); end if;
  update fm.entries e set end_amt=coalesce((p_end->e.wallet->>'a')::numeric,0),
    status=case when e.proofs=0 then 'idle' when coalesce((p_end->e.wallet->>'a')::numeric,0)>=r.need then 'paid_share' else 'sold' end,
    shares=case when coalesce((p_end->e.wallet->>'a')::numeric,0)>=r.need then
      least(e.proofs, case when e.cap>c and not (coalesce((p_end->e.wallet->>'f')::numeric,0)>0 and (p_end->e.wallet->>'f')::numeric>=fm.cfg('foreman_min')::numeric) then c else e.cap end) else 0 end,
    nonces='{}' where mint=p_mint and n=p_n;
  update fm.rounds set settled_at=fm.now(), miners=(select count(*) from fm.entries where mint=p_mint and n=p_n and shares>0),
    shares=(select coalesce(sum(shares),0) from fm.entries where mint=p_mint and n=p_n) where mint=p_mint and n=p_n returning jsonb_build_object('miners',miners,'shares',shares) into out_;
 
  if fm.cur()=p_n+1 and p_need is not null then
    insert into fm.rounds(mint,n,need,price) values(p_mint,p_n+1,p_need,p_price) on conflict do nothing;
    insert into fm.entries(mint,n,wallet,start_amt,start_fm,accounts,fm_accounts,cap)
      select e.mint,p_n+1,e.wallet,e.end_amt,coalesce((p_end->e.wallet->>'f')::numeric,0),e.accounts,e.fm_accounts,
        case when fm.cfg('foreman_mint')<>'' and coalesce((p_end->e.wallet->>'f')::numeric,0)>0 and (p_end->e.wallet->>'f')::numeric>=fm.cfg('foreman_min')::numeric then fm.cfg('cap_foreman')::int else c end
      from fm.entries e join fm.rounds q on q.mint=p_mint and q.n=p_n+1 where e.mint=p_mint and e.n=p_n and e.proofs>0 and e.end_amt>=q.need on conflict do nothing;
  end if;
  return out_;
end $$;
create function public.fm_board(p_mint text) returns jsonb language sql volatile security definer set search_path='' as $$
  select jsonb_build_object('mine',(select jsonb_build_object('mint',mint,'symbol',symbol,'name',name,'image',image,'decimals',decimals,'pot',pot_lamports,'pot_address',pot_address,'pot_at',pot_at) from fm.mines where mint=p_mint),
    'round',fm.cur(),'ends',extract(epoch from fm.ends(fm.cur())),'now',extract(epoch from fm.now()),'bits',fm.cfg('bits')::int,'round_s',fm.cfg('round_s')::int,'payouts',fm.cfg('payouts'),'foreman',fm.cfg('foreman_mint'),'cap',fm.cfg('cap')::int,'cap_foreman',fm.cfg('cap_foreman')::int,'min_usd',fm.cfg('min_usd')::int,
    'last',(select coalesce(jsonb_agg(l),'[]') from (select n,miners,shares from fm.rounds where mint=p_mint and settled_at is not null and shares>0 order by n desc limit 6) l),
    'need',(select need from fm.rounds where mint=p_mint and n=fm.cur()),
    'top',(select coalesce(jsonb_agg(t),'[]') from (select wallet,proofs,cap from fm.entries where mint=p_mint and n=fm.cur() and proofs>0 order by proofs desc,last_at limit 50) t),
    'miners',(select count(*) from fm.entries where mint=p_mint and n=fm.cur() and proofs>0),'proofs',(select coalesce(sum(proofs),0) from fm.entries where mint=p_mint and n=fm.cur())) $$;
create function public.fm_me(p_token text,p_mint text) returns jsonb language sql volatile security definer set search_path='' as $$
  select jsonb_build_object('wallet',fm.who(p_token),'rounds',(select coalesce(jsonb_agg(t),'[]') from (select e.n,e.proofs,e.shares,e.status,r.shares total from fm.entries e join fm.rounds r on r.mint=e.mint and r.n=e.n
    where e.mint=p_mint and e.wallet=fm.who(p_token) and e.proofs>0 order by e.n desc limit 8) t)) $$;
create function public.fm_mines() returns jsonb language sql volatile security definer set search_path='' as $$
  select coalesce(jsonb_agg(t order by t.miners desc,t.opened_at),'[]') from (select m.mint,m.symbol,m.name,m.image,m.opened_at,m.pot_lamports pot,
    (select coalesce(sum(e.proofs),0) from fm.entries e where e.mint=m.mint and e.n=fm.cur()) proofs,
    (select count(*) from fm.entries e where e.mint=m.mint and e.n=fm.cur() and proofs>0) miners from fm.mines m where not m.hidden order by 8 desc,m.opened_at limit 200) t $$;
do $$ declare f text; begin
  if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if;
  if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
  if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role; end if;
  for f in select oid::regprocedure::text from pg_proc where pronamespace='public'::regnamespace and proname like 'fm\_%' loop
    execute 'revoke all on function '||f||' from public, anon, authenticated'; execute 'grant execute on function '||f||' to service_role'; end loop;
  for f in select oid::regprocedure::text from pg_proc where pronamespace='public'::regnamespace and proname in ('fm_job','fm_submit','fm_board','fm_mines','fm_me') loop
    execute 'grant execute on function '||f||' to anon'; end loop;
end $$;
revoke all on all functions in schema fm from public;
revoke usage on schema fm from anon, authenticated;
