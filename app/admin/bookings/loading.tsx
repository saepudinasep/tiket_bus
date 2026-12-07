import { SkeletonTablePage } from "../components/Skeleton";
export default function BookingsLoading() {
  return <SkeletonTablePage rows={12} cols={6} />;
}
