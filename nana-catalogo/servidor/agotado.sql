-- «agotado»: las clientas lo siguen viendo, pero no se puede pedir ni vender
alter table public.nana_prendas drop constraint nana_prendas_estado_check, add constraint nana_prendas_estado_check check (estado in ('disponible','separado','agotado','vendido'));
