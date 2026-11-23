-- 022: Creator passes.
--
-- A creator pass is a ticket for someone who helped Hili. It is stored as a
-- normal, already-confirmed order for KES 0, so it flows through the same
-- ticket numbering, QR code, check-in, attendee list and (for the cinema) seat
-- map as any other ticket. orders.is_creator_pass marks it so that:
--   * the ticket PDF says "Creator pass" and carries the non-redeemable note
--   * the Overview numbers and revenue do not count it as a sale
--
-- Service role only. Safe to run more than once.

alter table public.orders add column if not exists is_creator_pass boolean not null default false;
alter table public.orders add column if not exists pass_note text;
create index if not exists orders_creator_pass_idx on public.orders (is_creator_pass) where is_creator_pass;

create or replace function public.issue_creator_pass(
  p_event uuid,
  p_name  text,
  p_email text,
  p_seat  uuid default null,
  p_note  text default null,
  p_by    uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_event  public.events%rowtype;
  v_number text;
  v_order  uuid;
  v_label  text;
  v_name   text := left(trim(coalesce(p_name, '')), 120);
begin
  if v_name = '' then raise exception 'BAD_NAME'; end if;
  select * into v_event from public.events where id = p_event;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if v_event.ticket_prefix is null then raise exception 'EVENT_HAS_NO_TICKET_PREFIX'; end if;
  if v_event.event_type = 'cinema' and p_seat is null then raise exception 'SEAT_REQUIRED'; end if;

  v_number := 'CP-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));

  insert into public.orders (
    order_number, event_id, purchaser_name, purchaser_email, purchaser_phone,
    amount_kes, status, payment_provider, mpesa_name,
    confirmed_at, confirmed_by, is_creator_pass, pass_note
  ) values (
    v_number, p_event, v_name,
    coalesce(nullif(lower(trim(p_email)), ''), 'hilistreaming.co@gmail.com'),
    '-', 0, 'confirmed', 'manual', 'CREATOR PASS',
    now(), p_by, true, nullif(left(trim(coalesce(p_note, '')), 300), '')
  ) returning id into v_order;

  insert into public.order_items (order_id, ticket_type_id, quantity, unit_price_kes, attendee_names, seat_ids)
  values (v_order, null, 1, 0, to_jsonb(array[v_name]),
          case when p_seat is null then '[]'::jsonb else to_jsonb(array[p_seat]) end);

  if p_seat is not null then
    if not exists (select 1 from public.seats where id = p_seat and layout_id = v_event.seat_layout_id) then
      raise exception 'SEAT_NOT_FOUND';
    end if;
    begin
      insert into public.seat_reservations (event_id, seat_id, status, order_id, unit_price_kes)
      values (p_event, p_seat, 'sold', v_order, 0);
    exception when unique_violation then
      raise exception 'SEAT_TAKEN';
    end;
    select label into v_label from public.seats where id = p_seat;
  end if;

  perform public.generate_tickets_for_order(v_order);

  return jsonb_build_object('order_id', v_order, 'order_number', v_number, 'seat', v_label);
end $$;

revoke execute on function public.issue_creator_pass(uuid, text, text, uuid, text, uuid) from public, anon, authenticated;
grant  execute on function public.issue_creator_pass(uuid, text, text, uuid, text, uuid) to service_role;
