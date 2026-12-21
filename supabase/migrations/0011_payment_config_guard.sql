-- 0011_payment_config_guard.sql
-- A payment method can only be marked "configured" (accepted at checkout)
-- once it has real details: non-empty holder / number / instructions, and no
-- leftover demonstration placeholder text. Enforced in the database so the
-- rule holds regardless of which client writes the row.

create or replace function public.tg_payment_method_guard()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.account_holder := btrim(new.account_holder);
  new.account_number := btrim(new.account_number);
  new.instructions   := btrim(new.instructions);

  if new.configured then
    if new.account_holder = '' or new.account_number = '' or new.instructions = '' then
      raise exception 'payment_details_incomplete' using errcode = 'P0001';
    end if;
    if new.account_holder ~* 'demo|sample|example|placeholder'
       or new.account_number ~ '^[0\s-]+$'
       or new.account_number ~* 'demo|x{3,}' then
      raise exception 'payment_details_are_demo' using errcode = 'P0001';
    end if;
    if char_length(regexp_replace(new.account_number, '\D', '', 'g')) < 6 then
      raise exception 'payment_number_invalid' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists payment_methods_guard on public.payment_methods;
create trigger payment_methods_guard
  before insert or update on public.payment_methods
  for each row execute procedure public.tg_payment_method_guard();

alter table public.payment_methods
  add constraint payment_methods_holder_len check (char_length(account_holder) <= 120),
  add constraint payment_methods_number_len check (char_length(account_number) <= 40),
  add constraint payment_methods_instr_len  check (char_length(instructions) <= 600);

alter table public.store_settings
  add constraint store_settings_note_len check (char_length(site_note) <= 400),
  add constraint store_settings_wrap_fee_max check (wrap_fee_minor <= 10000000);
