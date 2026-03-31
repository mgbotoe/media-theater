import { redirect } from "next/navigation";

export default function AnimeCalendarRedirect() {
	redirect("/calendar?tab=anime");
}
