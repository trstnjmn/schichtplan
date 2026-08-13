export default function Loading() {
  return (
    <div className="flex justify-center items-center h-screen">
      <span className="loading loading-spinner loading-lg text-primary"></span>
      <p className="ml-2">Meine Schichten werden geladen...</p>
    </div>
  );
}
