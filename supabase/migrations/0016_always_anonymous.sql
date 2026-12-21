-- 0016: Every gift is anonymous.
--
-- Checkout no longer offers "Reveal my name". This trigger makes the rule hold
-- even if a request sent directly to create_order asks to reveal the buyer.

create or replace function public.force_anonymous_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.reveal_purchaser := false;
  return new;
end;
$$;

revoke all on function public.force_anonymous_order() from public, anon, authenticated;

drop trigger if exists orders_force_anonymous on public.orders;
create trigger orders_force_anonymous
  before insert or update of reveal_purchaser on public.orders
  for each row execute function public.force_anonymous_order();
