/*
 * Cash on Delivery runs inside Razorpay Magic Checkout: the shopper picks
 * "Cash on Delivery" in Razorpay's sheet and pays the courier. The site only
 * says COD is available where it really is, so it needs Magic Checkout on and
 * NEXT_PUBLIC_COD=1 (set once the admin offers COD to Razorpay and Razorpay
 * has COD switched on for the account). Preview first.
 */
export const COD_ON = process.env.NEXT_PUBLIC_ONLINE_PAYMENTS === "1" && process.env.NEXT_PUBLIC_MAGIC_CHECKOUT === "1" && process.env.NEXT_PUBLIC_COD === "1";

/** What Razorpay adds for Cash on Delivery, and the order size it is waived from (the admin's MAGIC_COD_FEE and COD_FEE_FREE_FROM_PAISE). */
export const COD_FEE = 79;
export const COD_FEE_FREE_FROM = 999;
