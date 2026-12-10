-- Run AFTER 001_bloom.sql. Safe to repeat. Create the two Auth users first.
begin;
insert into public.gardens(id) values('b1000000-0000-4000-8000-000000000001') on conflict do nothing;
insert into public.garden_settings(garden_id,final_letter) values('b1000000-0000-4000-8000-000000000001',$letter$Durante todos estos meses cuidaste esta pequeña flor, mientras nosotros cuidábamos algo mucho más grande: nuestro amor.

Cada gota de agua, cada día de espera, cada llamada y cada noche juntos nos trajeron hasta aquí.

Hoy ya no necesitas imaginar cómo sería abrazarme.

Hoy, mi amor, por fin puedo florecer a tu lado.$letter$) on conflict do nothing;
insert into public.garden_signals(garden_id) values('b1000000-0000-4000-8000-000000000001') on conflict do nothing;
insert into public.collectibles(id,name,slot,min_days,min_water,min_pets) values
 ('terracotta','Maceta de casa','pot',0,null,null),('moon-pot','Maceta de Luna','pot',7,3,null),
 ('pebbles','Piedritas del camino','ornament',0,null,null),('fairy-lights','Luces para esperarnos','ornament',0,null,10),
 ('craft-block','Un bloquecito de Minecraft','ornament',30,null,null),('terraria-star','Estrellita de Terraria','ornament',60,null,null),
 ('clover','Nuestro trébol de Black Clover','ornament',90,null,null),('rack-chancho','Rack y Chancho','ornament',120,null,null) on conflict do nothing;
insert into public.special_dates(garden_id,month,day,title,message)
 select 'b1000000-0000-4000-8000-000000000001'::uuid,v.* from (values
 (12,25,'Una Navidad juntitos','Mi regalo favorito sigue siendo escucharte sonreír.'),
 (1,1,'Otro cielo contigo','Un año que nos acerca al primer abrazo.'),
 (2,14,'Mi lugar favorito eres tú','Gracias por hacerme sentir acompañado desde tan lejos.'),
 (9,19,'Cumpleaños de Ángel','Mi deseo de cumpleaños tiene tu nombre, Chancho.')
 ) v(month,day,title,message)
 where not exists(select 1 from public.special_dates s where s.garden_id='b1000000-0000-4000-8000-000000000001' and s.month=v.month and s.day=v.day);
commit;

-- ACCOUNT SETUP: replace the two literal email placeholders in the PRIVATE SQL editor.
-- Never commit the filled version. This fails rather than granting access to unknown accounts.
-- do $$
-- declare angel uuid; chancho uuid;
-- begin
--  select id into strict angel from auth.users where email='ANGEL_EMAIL';
--  select id into strict chancho from auth.users where email='CHANCHO_EMAIL';
--  if angel=chancho then raise exception 'Se necesitan dos cuentas distintas'; end if;
--  insert into public.profiles values(angel,'Ángel'),(chancho,'Chancho') on conflict(id) do nothing;
--  insert into public.garden_members values
--   ('b1000000-0000-4000-8000-000000000001',angel,'admin'),
--   ('b1000000-0000-4000-8000-000000000001',chancho,'player');
-- end $$;
