import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { updateOrder } from "@/lib/shopStore";

/** Gère le retour de Stripe / PayPal sur /magasin?order=…&paid=… */
export const PaymentReturnHandler = () => {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = q.get("order"), paid = q.get("paid");
    if (!id || !paid) return;
    const clean = () => window.history.replaceState({}, "", window.location.pathname);
    if (paid === "cancel") {
      const cancelToken = q.get("cancel_token");
      if (!cancelToken) {
        toast({ title: "Paiement annulé", description: `Commande ${id} conservée en attente de paiement.` });
        clean();
        return;
      }
      void supabase.functions.invoke("shop-checkout", { body: { action: "cancel-order", orderId: id, cancelToken } })
        .then(({ data, error }) => {
          if (error || !data?.ok) {
            toast({ title: "Paiement annulé", description: "La commande est en attente ; les avantages seront libérés après vérification.", variant: "destructive" });
          } else {
            updateOrder(id, { status: "cancelled" });
            toast({ title: "Paiement annulé", description: `Commande ${id} annulée ; coupon et solde cadeau libérés.` });
          }
        })
        .catch(() => toast({ title: "Paiement annulé", description: "La commande est conservée en attente et sera vérifiée." }))
        .finally(clean);
      return;
    }
    if (paid === "stripe") {
      toast({ title: "Merci pour votre paiement", description: `Commande ${id} : la confirmation arrive par e-mail dès que la banque valide.` });
      clean(); return;
    }
    if (paid === "paypal") {
      void supabase.functions.invoke("shop-checkout", { body: { action: "paypal-capture", orderId: id, paypalToken: q.get("token") } }).then(({ data }) => {
        if (data?.status === "COMPLETED") {
          updateOrder(id, { status: "paid" });
          toast({ title: "Paiement PayPal reçu", description: `Commande ${id} confirmée.` });
        } else toast({ title: "Paiement PayPal non confirmé", variant: "destructive" });
        clean();
      });
    }
  }, []);
  return null;
};
