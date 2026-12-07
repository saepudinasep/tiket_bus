import { SkeletonTablePage } from "../components/Skeleton";
export default function SchedulesLoading() {
  return <SkeletonTablePage rows={10} cols={6} />;
}
