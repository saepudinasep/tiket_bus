import { SkeletonTablePage } from "../components/Skeleton";
export default function BusesLoading() {
  return <SkeletonTablePage rows={8} cols={6} />;
}
