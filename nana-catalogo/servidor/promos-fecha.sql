-- La promo puede llevar «h», el último día que vale (hora de Lima). Pasado ese día el pedido se cobra a precio normal.
do $x$ declare f text; n text; begin
  f := pg_get_functiondef('nana_privado.promo(jsonb)'::regprocedure);
  n := replace(replace(f, '  return case', $a$  if p ? 'h' then
    if coalesce(p->>'h', '') !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then return null; end if;
    begin perform (p->>'h')::date; exception when others then return null; end; h := jsonb_build_object('h', p->>'h');
  end if;
  return case$a$), 'x numeric;', $a$x numeric; h jsonb := '{}';$a$);
  n := regexp_replace(n, 'end;\s+end', 'end || h; end'); if n = f or n !~ '\|\| h;' then raise exception 'no se encontró promo'; end if; execute n;
  f := pg_get_functiondef('public.nana_pide(uuid,text,text,text,text,jsonb,text)'::regprocedure);
  -- Un cuarto de hora de gracia, para quien envía justo al terminar el día
  n := replace(f, $a$select coalesce(datos->'promos', '{}') into promos from public.nana_ajustes where id;$a$, $a$select coalesce(jsonb_object_agg(e.key, e.value), '{}') into promos from public.nana_ajustes a cross join lateral jsonb_each(coalesce(a.datos->'promos', '{}')) e
    where a.id and (e.value->>'h' is null or (e.value->>'h')::date >= ((now() - interval '15 minutes') at time zone 'America/Lima')::date);$a$);
  if n = f then raise exception 'no se encontró nana_pide'; end if; execute n;
end $x$;
