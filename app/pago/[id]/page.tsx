import SiteHeader from "../../components/SiteHeader";
import PaymentClient from "./PaymentClient";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PagoPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <>
      <SiteHeader />
      <PaymentClient id={id} />
    </>
  );
}
