// Показывается, пока загружается лениво подключённая страница (Suspense fallback).
export function Loader({ text = 'Loading...' }) {
  return (
    <div className="loader" role="status">
      {text}
    </div>
  );
}
