import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icon";
import { COD_FEE, COD_FEE_FREE_FROM, COD_ON } from "@/lib/cod";
import { inr } from "@/lib/format";
import { FREE_DELIVERY_FROM, POLICY } from "@/lib/merch";

/**
 * Delivery, dispatch, Cash on Delivery and returns in one panel under the buy
 * buttons, with the PIN check (`children`) at its head: open to start with, and
 * the heading folds it away. `single` is a gift that counts towards free
 * delivery (not a return gift, pack or hamper).
 */
export function ShippingReturns({ single, fast, children }: { single: boolean; fast?: boolean; children?: ReactNode }) {
  const sent = `within ${fast ? 24 : 48} hours`;
  const rows: [string, string][] = [
    single
      ? ["Free shipping", `Across India on single gifts when your order comes to ${inr(FREE_DELIVERY_FROM)} or more.`]
      : ["Shipping", "Across India by tracked courier. The price goes by weight and shows at checkout."],
    ["Prepaid orders", `Paid online? We start packing straight away and send it ${sent}.`],
    ...(COD_ON ? [["COD orders", `We call you to confirm first, then send it ${sent}. ${inr(COD_FEE)} is added on orders under ${inr(COD_FEE_FREE_FROM)}.`] as [string, string]] : []),
    ["Returns", `Arrived damaged or wrong? Tell us within ${POLICY.reportHours} hours with a photo. We collect it free, then replace or refund it. We don't take returns for a change of mind.`],
  ];
  return (
    <details className="d-shipret" open>
      <summary>
        <Icon name="truck" size={22} />
        <h2>Shipping &amp; Returns</h2>
        <span className="d-shipret-sign">
          <Icon name="plus" size={18} />
          <Icon name="minus" size={18} />
        </span>
      </summary>
      {children}
      {rows.map(([k, v]) => (
        <p key={k}>
          <b>{k}:</b> {v}
        </p>
      ))}
      <p>
        <Link href="/help/returns">Full returns policy</Link>
      </p>
    </details>
  );
}
