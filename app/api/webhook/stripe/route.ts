import { NextResponse } from "next/server";
import Stripe from "stripe";

export async function POST(req: Request) {
  const cle = process.env.STRIPE_SECRET_KEY;
  const secretWebhook = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");

  if (!cle || !secretWebhook || !signature) {
    return NextResponse.json({ error: "Configuration manquante." }, { status: 400 });
  }

  const stripe = new Stripe(cle);
  const corps = await req.text();

  let evenement: Stripe.Event;
  try {
    evenement = stripe.webhooks.constructEvent(corps, signature, secretWebhook);
  } catch {
    return NextResponse.json({ error: "Signature invalide." }, { status: 400 });
  }

  switch (evenement.type) {
    case "checkout.session.completed": {
      const s = evenement.data.object as Stripe.Checkout.Session;
      console.log("Paiement confirmé", s.id, s.metadata?.formule, s.payment_status);
      break;
    }
    case "invoice.payment_failed":
      console.log("Paiement d’abonnement échoué", evenement.id);
      break;
    case "customer.subscription.deleted":
      console.log("Abonnement résilié", evenement.id);
      break;
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
