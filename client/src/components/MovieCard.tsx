import { Link } from "react-router-dom";
import { Play } from "lucide-react";

export interface Movie {
  id: number;
  title: string;
  category: string;
  year: number;
  type: "Free" | "Premium";
  price?: number;
  poster: string;
}

interface Props {
  movie: Movie;
}

function MovieCard({ movie }: Props) {
  return (
    <article className="movie-card">
      <Link to={`/movies/${movie.id}`} className="poster">
        <img src={movie.poster} alt={movie.title} />

        <span className={`movie-badge ${movie.type.toLowerCase()}`}>
          {movie.type === "Free" ? "FREE" : "PREMIUM"}
        </span>

        <div className="poster-overlay">
          <span className="play-icon">
            <Play fill="currentColor" size={22} />
          </span>
        </div>
      </Link>

      <div className="movie-info">
        <div>
          <h3>{movie.title}</h3>
          <p>
            {movie.category} · {movie.year}
          </p>
        </div>

        {movie.type === "Premium" && (
          <span className="movie-price">
            TZS {movie.price?.toLocaleString()}
          </span>
        )}
      </div>
    </article>
  );
}

export default MovieCard;
