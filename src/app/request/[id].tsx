import { useLocalSearchParams, Redirect } from "expo-router";

export default function RequestDetailRoute() {
	const params = useLocalSearchParams<{ id?: string }>();
	const id = Array.isArray(params.id) ? params.id[0] : params.id;
	const isValidId = Boolean(id && Number.isInteger(Number(id)));

	if (!isValidId) return <Redirect href="/requests" />;

	return <Redirect href={`/chat?type=solicitud&id=${id}`} />;
}
