export default function Avatar({ user, size = 40, className = '' }) {
  const letter = user?.avatar || user?.name?.charAt(0)?.toUpperCase() || '?';
  const photo = user?.photo;

  return (
    <div
      className={`rounded-xl flex items-center justify-center font-bold text-black overflow-hidden shrink-0 ${photo ? '' : 'sidebar-avatar'} ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {photo ? (
        <img src={photo} alt="avatar" className="w-full h-full object-cover" />
      ) : (
        letter
      )}
    </div>
  );
}
