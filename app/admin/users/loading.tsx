import { SkeletonTablePage } from "../components/Skeleton";
export default function UsersLoading() {
  return <SkeletonTablePage rows={6} cols={5} />;
}
