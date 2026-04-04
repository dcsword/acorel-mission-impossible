import './Badge.css';

export default function Badge({ level }) {
  return (
    <span className={`badge badge-${level.toLowerCase()}`}>
      {level}
    </span>
  );
}
