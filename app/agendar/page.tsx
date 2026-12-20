import SiteHeader from "../components/SiteHeader";
import { CITIES } from "../lib/links";
import BookingClient from "./BookingClient";

type PageProps = {
  searchParams: Promise<{ city?: string }>;
};

export default async function AgendarPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedCity = params.city ?? "";
  const initialCity =
    CITIES.find(
      (city) => city.toLowerCase() === requestedCity.trim().toLowerCase()
    ) ?? "";

  return (
    <>
      <SiteHeader />
      <BookingClient initialCity={initialCity} />
    </>
  );
}
