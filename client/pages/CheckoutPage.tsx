import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Info,
  Loader2,
  Phone,
  Receipt,
  TriangleAlert,
  User,
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import PlaceholderPage from "@/components/PlaceholderPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPrice, getEventBySlug, salesStatus, type HiliEvent } from "@/lib/events";
import { clearSeatOrder, getHoldToken, holdIsActive, loadSeatOrder, releaseExpiredHolds, removeSeatFromOrder } from "@/lib/seats";
import type { PaymentConfig } from "@shared/api";

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  return digits;
}

// ─── Payment Instructions ────────────────────────────────────────────────────

const DEFAULT_TILL_NUMBER = "5451657";
const DEFAULT_TILL_NAME = "PRESTIGE CINEMA 6";

function PaymentInstructions({
  config,
  amount,
}: {
  config: PaymentConfig | null;
  amount: number;
}) {
  // Every event uses the same till and the same steps unless an admin saves a payment
  // config for that event. Only the tickets change from event to event.
  const number = config?.number ?? DEFAULT_TILL_NUMBER;
  const tillName = config ? config.till_name : DEFAULT_TILL_NAME;
  const isTill = !config || config.payment_type === "till";
  const accountRef = config?.account_number;

  return (
    <div className="rounded-3xl border border-border bg-card p-6">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
          <Phone className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="font-semibold">Pay via M-Pesa</p>
          <p className="text-xs text-muted-foreground">
            {isTill ? "Buy Goods & Services" : "Paybill"}
          </p>
        </div>
      </div>

      {config?.instructions ? (
        <div
          className="mt-4 text-sm leading-7 text-muted-foreground"
          dangerouslySetInnerHTML={{ __html: config.instructions }}
        />
      ) : (
        <ol className="mt-4 space-y-2 text-sm text-muted-foreground">
          <li className="flex gap-2">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">1</span>
            Open M-Pesa on your phone
          </li>
          <li className="flex gap-2">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">2</span>
            Select <strong className="text-foreground">Lipa na M-Pesa</strong>
          </li>
          <li className="flex gap-2">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">3</span>
            {isTill
              ? <>Select <strong className="text-foreground">Buy Goods and Services</strong></>
              : <>Select <strong className="text-foreground">Pay Bill</strong></>}
          </li>
          <li className="flex gap-2">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">4</span>
            {isTill ? (
              <span>Enter Till Number: <strong className="font-mono text-foreground">{number}</strong>{tillName ? <span className="text-muted-foreground"> ({tillName})</span> : null}</span>
            ) : (
              <span>Enter Business Number: <strong className="font-mono text-foreground">{number}</strong></span>
            )}
          </li>
          {!isTill && accountRef && (
            <li className="flex gap-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">5</span>
              Enter Account Number: <strong className="font-mono text-foreground">{accountRef}</strong>
            </li>
          )}
          <li className="flex gap-2">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">{!isTill && accountRef ? "6" : "5"}</span>
            Enter the exact amount:{" "}
            <strong className="text-foreground">{formatPrice(amount)}</strong>
          </li>
          <li className="flex gap-2">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">{!isTill && accountRef ? "7" : "6"}</span>
            Enter your M-Pesa PIN and complete payment
          </li>
          <li className="flex gap-2">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">{!isTill && accountRef ? "8" : "7"}</span>
            Return here and click{" "}
            <strong className="text-foreground">I've Completed Payment</strong>
          </li>
        </ol>
      )}

      <div className="mt-5 rounded-2xl bg-muted p-4 text-xs leading-6 text-muted-foreground">
        <Info className="mb-1 inline h-3.5 w-3.5" />{" "}
        <strong className="text-foreground">Important:</strong> Please enter your full name exactly as
        it appears on your M-Pesa account when purchasing your ticket. This helps us match your
        payment to your order.
      </div>
    </div>
  );
}

// ─── Confirmation screen ─────────────────────────────────────────────────────

function ConfirmationScreen({
  orderNumber,
  email,
  eventTitle,
  seats,
}: {
  orderNumber: string;
  email: string;
  eventTitle: string;
  seats: string[];
}) {
  return (
    <Layout hideFooter>
      <div className="container flex min-h-[80vh] max-w-xl flex-col items-center justify-center py-20 text-center">
        <CheckCircle2 className="h-16 w-16 text-primary" />
        <p className="mt-7 text-[10px] font-semibold uppercase tracking-[.3em] text-primary">
          Order received
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold">
          Thank you for booking {eventTitle}!
        </h1>
        <p className="mt-5 leading-7 text-muted-foreground">
          We've received your ticket order and are currently verifying your payment. Once your
          payment is confirmed, your ticket will be sent to{" "}
          <strong className="text-foreground">{email}</strong>.
        </p>

        <div className="mt-8 w-full rounded-3xl border border-border bg-card p-6 text-left">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Order Number</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-wider text-foreground">
            {orderNumber}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Keep this number for your records. You can use it to follow up on your order.
          </p>
        </div>

        {seats.length > 0 && (
          <div className="mt-6 w-full rounded-3xl border border-border bg-card p-6 text-left">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Your seats</p>
            <p className="mt-2 font-mono text-xl font-bold tracking-wider text-foreground">{seats.join(" · ")}</p>
          </div>
        )}

        <div className="mt-6 w-full rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left text-sm text-amber-800">
          <ClipboardList className="mb-1 inline h-4 w-4" />{" "}
          <strong>What happens next?</strong>
          <p className="mt-1">
            Our team will verify your M-Pesa payment and send your ticket to your email. This
            usually takes a few minutes during business hours.
          </p>
        </div>

        <Button asChild className="mt-8 w-full">
          <Link to="/">Return to Home</Link>
        </Button>
      </div>
    </Layout>
  );
}

// ─── Main CheckoutPage ───────────────────────────────────────────────────────

function useCountdown(expiresAt: string | undefined) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!expiresAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);
  if (!expiresAt) return null;
  return Math.max(0, Date.parse(expiresAt) - now);
}

export default function CheckoutPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const [event, setEvent] = useState<HiliEvent | null>(null);
  const [loading, setLoading] = useState(true);

  // Seat bookings come from the seat map (kept in this tab's storage); tier bookings come from the URL.
  const seatMode = params.get("mode") === "seats";
  const seatOrder = slug && seatMode ? loadSeatOrder(slug) : null;
  const quantity = seatOrder ? seatOrder.seatIds.length : Number(params.get("quantity")) || 1;
  const email = params.get("email") || "";
  const ageConfirmed = params.get("ageConfirmed") === "1";
  const names = (() => {
    try {
      const v = JSON.parse(params.get("names") || "[]");
      return Array.isArray(v) ? v.filter((n): n is string => typeof n === "string") : [];
    } catch {
      return [];
    }
  })();

  const [mpesaName, setMpesaName] = useState(names[0] || "");
  const [phone, setPhone] = useState("");
  const [txCode, setTxCode] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "retrying" | "done" | "error">("idle");
  const [orderNumber, setOrderNumber] = useState("");
  const [doneSeats, setDoneSeats] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [codeInput, setCodeInput] = useState("");
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [applied, setApplied] = useState<{ code: string; amountKes: number } | null>(null);
  // One idempotency key per checkout mount. Reused on every retry so the
  // database never creates two orders for one payment, even if the user
  // double-clicks or the network drops and they hit Try again.
  const idempotencyKey = useRef(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
  const remainingMs = useCountdown(seatOrder?.expiresAt);

  // Load event
  useEffect(() => {
    if (!slug) return;
    let active = true;
    const load = async () => {
      const ev = await getEventBySlug(slug);
      if (active) {
        setEvent(ev);
        setLoading(false);
      }
    };
    void load();
    // Buyer came back from the M-Pesa app → fire the new 014 cleanup RPC so
    // any stale / expired seat holds free up immediately. Safe to call many
    // times; fails over to the old 24h endpoint when the migration isn't
    // deployed yet.
    void releaseExpiredHolds().catch(() => undefined);
    return () => { active = false; };
  }, [slug]);

  // Load payment config for this event
  useEffect(() => {
    if (!event?.slug) return;
    fetch(`/api/payment-config/${event.slug}`)
      .then((r) => r.json())
      .then((data: { config: PaymentConfig | null }) => {
        if (data.config) setPaymentConfig(data.config);
      })
      .catch((err) => {
        console.error("Failed to load payment config:", err);
      });
  }, [event?.slug]);

  // Restore form state from localStorage - only once on mount
  const hasRestored = useRef(false);
  useEffect(() => {
    if (hasRestored.current) return;
    hasRestored.current = true;
    const savedState = localStorage.getItem(`checkout-${slug}`);
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        if (parsed.mpesaName) setMpesaName(parsed.mpesaName);
        if (parsed.phone) setPhone(parsed.phone);
        if (parsed.txCode) setTxCode(parsed.txCode);
      } catch {}
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save form state to localStorage (debounced)
  useEffect(() => {
    if (!slug) return;
    const timer = setTimeout(() => {
      localStorage.setItem(`checkout-${slug}`, JSON.stringify({ mpesaName, phone, txCode }));
    }, 500);
    return () => clearTimeout(timer);
  }, [slug, mpesaName, phone, txCode]);

  if (loading) {
    return (
      <Layout hideFooter>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-foreground/40" />
        </div>
      </Layout>
    );
  }

  // Shown before the guards below: submitting clears the stored seat selection.
  if (status === "done") {
    return <ConfirmationScreen orderNumber={orderNumber} email={email} eventTitle={event?.title ?? "your event"} seats={doneSeats} />;
  }

  const ticket = seatMode
    ? event?.ticketTypes.find((t) => t.id === seatOrder?.tierId)
    : event?.ticketTypes.find((t) => t.id === params.get("ticket"));

  if (!event || (seatMode ? !seatOrder : !ticket)) {
    return (
      <PlaceholderPage
        title="Checkout unavailable"
        description="Please return to the event and try again."
      />
    );
  }

  if (!email || names.length !== quantity) {
    return (
      <PlaceholderPage
        title="Missing order details"
        description="Please start from the ticket selection page."
      />
    );
  }

  if (!ageConfirmed) {
    return (
      <PlaceholderPage
        title="Age confirmation required"
        description="You must confirm you are 18 years or older to purchase tickets. Please go back and confirm your age."
        action={
          <Link to={seatMode ? `/seats/${event?.slug}` : `/tickets/${event?.slug}`} className="inline-flex items-center gap-2 font-semibold underline">
            <ArrowLeft className="h-4 w-4" /> Back to tickets
          </Link>
        }
      />
    );
  }

  const unitPrice = seatMode ? (seatOrder?.unitPrice ?? ticket?.price ?? 0) : ticket!.price;
  const subtotal = unitPrice * quantity;
  const discount = applied ? Math.min(applied.amountKes, subtotal) : 0;
  const total = subtotal - discount;

  const applyCode = async () => {
    const c = codeInput.trim();
    if (!c || !event) return;
    setCodeBusy(true);
    setCodeError("");
    try {
      const r = await fetch("/api/discount-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventSlug: event.slug, code: c }),
      });
      const d = (await r.json()) as { valid?: boolean; code?: string; amountKes?: number; error?: string };
      if (d.valid && d.code && d.amountKes) setApplied({ code: d.code, amountKes: d.amountKes });
      else { setApplied(null); setCodeError(d.error || "That code is not valid."); }
    } catch {
      setCodeError("Could not check the code. Please try again.");
    } finally {
      setCodeBusy(false);
    }
  };
  const sales = salesStatus(event);
  const itemName = seatMode ? (ticket ? `${ticket.name} · seats` : "Cinema seats") : ticket!.name;
  const minutes = remainingMs === null ? null : Math.floor(remainingMs / 60000);
  const seconds = remainingMs === null ? null : Math.floor((remainingMs % 60000) / 1000);

  const submit = async () => {
    if (!phone.trim() || !mpesaName.trim()) return;
    setStatus("submitting");
    setErrorMsg("");
    setErrorCode("");

    try {
      const res = await fetch("/api/orders/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventSlug: event.slug,
          // The server works out the price itself; only what was chosen is sent.
          ticketTypeId: ticket?.id,
          seatIds: seatOrder?.seatIds,
          holdToken: seatOrder ? getHoldToken() : undefined,
          purchaserName: names[0],
          purchaserEmail: email,
          purchaserPhone: formatPhone(phone),
          mpesaName: mpesaName.trim(),
          mpesaTransactionCode: txCode.trim().toUpperCase() || undefined,
          attendeeNames: names,
          ageConfirmed: true,
          idempotencyKey: idempotencyKey.current,
          discountCode: applied?.code,
        }),
      });

      const data = (await res.json()) as { orderNumber?: string; seatLabels?: string[]; error?: string; code?: string };

      if (!res.ok && data.code === "DISCOUNT_INVALID") {
        setApplied(null);
        setCodeError(data.error || "That code is not valid.");
      }
      if (!res.ok) {
        setErrorMsg(data.error || "Could not submit your order. Please try again.");
        setErrorCode(data.code || "");
        setStatus("error");
        return;
      }

      // Clear saved checkout state
      localStorage.removeItem(`checkout-${slug}`);
      if (slug) clearSeatOrder(slug);

      setDoneSeats(data.seatLabels ?? seatOrder?.labels ?? []);
      setOrderNumber(data.orderNumber || "");
      setStatus("done");
    } catch {
      setErrorMsg("Network error. Please check your connection and try again.");
      setStatus("error");
    }
  };

  return (
    <Layout hideFooter>
      <div className="container max-w-2xl py-12 md:py-20">
        <Link
          to={seatMode ? `/attendee/${event.slug}?mode=seats` : `/attendee/${event.slug}?ticket=${ticket!.id}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to attendee details
        </Link>

        <p className="mt-10 text-[10px] font-semibold uppercase tracking-[.3em] text-primary">
          Step 3 / Payment
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight">
          Complete your payment
        </h1>
        <p className="mt-3 text-muted-foreground">
          Follow the steps below, then click the button to submit your order.
        </p>

        {/* Seat hold countdown */}
        {seatOrder && (
          <div className={`mt-6 rounded-2xl border p-4 text-sm ${holdIsActive(seatOrder) ? "border-border bg-card" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
            {holdIsActive(seatOrder) ? (
              <p>
                Your seats <strong>{seatOrder.labels.join(", ")}</strong> are held for{" "}
                <strong className="font-mono">{minutes}:{String(seconds).padStart(2, "0")}</strong>. Pay and submit before the time runs out.
              </p>
            ) : (
              <p>
                Your seat hold for <strong>{seatOrder.labels.join(", ")}</strong> has run out. If you have already paid, submit your order below
                and we'll keep the same seats if they are still free.
              </p>
            )}
          </div>
        )}

        {!seatMode && !sales.canBuy && (
          <div className="mt-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <TriangleAlert className="h-5 w-5 shrink-0" />
            <p>
              {sales.label}. If you have already paid, submit your order below and our team will look at it. Otherwise please don't pay.
            </p>
          </div>
        )}

        {/* Order summary */}
        <div className="mt-8 flex items-center justify-between rounded-2xl border border-border bg-card px-6 py-4">
          <div>
            <p className="font-display font-semibold">{itemName}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {event.title} · {quantity} {seatMode ? "seat" : "ticket"}{quantity > 1 ? "s" : ""}
              {seatMode && seatOrder ? ` (${seatOrder.labels.join(", ")})` : ""}
            </p>
          </div>
          <p className="font-display text-xl font-bold">{formatPrice(total)}</p>
        </div>

        {/* Creator code */}
        <div className="mt-4 rounded-2xl border border-border bg-card px-6 py-4">
          <p className="text-sm font-semibold">Have a creator code?</p>
          {applied ? (
            <div className="mt-2 flex items-center justify-between gap-3 text-sm">
              <p className="text-green-700">
                Code {applied.code} applied. You save {formatPrice(discount)}.
                {discount > 0 && <span className="text-muted-foreground"> Was {formatPrice(subtotal)}, now {formatPrice(total)}.</span>}
              </p>
              <button type="button" className="shrink-0 text-xs font-semibold underline" onClick={() => { setApplied(null); setCodeInput(""); }}>
                Remove
              </button>
            </div>
          ) : (
            <>
              <div className="mt-2 flex gap-2">
                <Input value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} placeholder="Enter code" className="max-w-[220px]" />
                <Button type="button" variant="outline" disabled={codeBusy || !codeInput.trim()} onClick={applyCode}>
                  {codeBusy ? "Checking…" : "Apply"}
                </Button>
              </div>
              {codeError && <p className="mt-2 text-sm text-red-600">{codeError}</p>}
            </>
          )}
        </div>

        {/* Payment instructions */}
        <div className="mt-6">
          <PaymentInstructions config={paymentConfig} amount={total} />
        </div>

        {/* Customer fields */}
        <div className="mt-8 space-y-4 rounded-3xl border border-border bg-card p-6">
          <p className="font-semibold">Your payment details</p>
          <p className="text-sm text-muted-foreground">
            Delivering {quantity} ticket{quantity > 1 ? "s" : ""} to{" "}
            <strong className="text-foreground">{email}</strong>.
          </p>

          {/* M-Pesa name */}
          <div>
            <label className="block text-sm font-semibold">
              M-Pesa Registered Name <span className="text-destructive">*</span>
            </label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Enter your name exactly as it appears in your M-Pesa account.
            </p>
            <div className="relative mt-2">
              <User className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <Input
                className="h-12 pl-11"
                value={mpesaName}
                onChange={(e) => setMpesaName(e.target.value)}
                placeholder="Full name on M-Pesa"
              />
            </div>
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm font-semibold">
              M-Pesa Phone Number <span className="text-destructive">*</span>
            </label>
            <div className="relative mt-2">
              <Phone className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <Input
                className="h-12 pl-11"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="07XX XXX XXX"
                inputMode="tel"
              />
            </div>
          </div>

          {/* Transaction code */}
          <div>
            <label className="block text-sm font-semibold">
              M-Pesa Transaction Code{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              You can find this code in your M-Pesa confirmation message. Providing it helps us
              verify your payment faster.
            </p>
            <div className="relative mt-2">
              <Receipt className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <Input
                className="h-12 pl-11 font-mono uppercase"
                value={txCode}
                onChange={(e) => setTxCode(e.target.value.toUpperCase())}
                placeholder="e.g. QK1234ABCD"
              />
            </div>
          </div>
        </div>

        {/* Error */}
        {status === "error" && (
          <div className="mt-6 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <TriangleAlert className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Order could not be submitted</p>
              <p className="mt-1">{errorMsg}</p>
              {errorCode === "SEAT_TAKEN" && (
                <Link to={`/seats/${event.slug}`} className="mt-2 inline-block font-semibold underline">Choose seats again</Link>
              )}
              {(errorCode === "SALES_CLOSED" || errorCode === "SEAT_TAKEN") && (
                <p className="mt-2">If you have already paid, please <Link to="/contact" className="font-semibold underline">contact us</Link> with your M-Pesa code.</p>
              )}
            </div>
          </div>
        )}

        {/* Submit */}
        <Button
          onClick={submit}
          disabled={status === "submitting" || !phone.trim() || !mpesaName.trim()}
          className="mt-6 h-14 w-full text-base font-semibold"
        >
          {status === "submitting" ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Submitting your order…
            </>
          ) : (
            "I've Completed Payment"
          )}
        </Button>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Clicking this button does not charge you. Your order will be reviewed after we verify your
          M-Pesa payment.
        </p>
      </div>
    </Layout>
  );
}
