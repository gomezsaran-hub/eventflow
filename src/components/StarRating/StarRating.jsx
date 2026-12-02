import { useId } from 'react'
import './StarRating.css'

function StarRating({ value = 0, onChange, label = 'Califica tu experiencia', readOnly = false }) {
  const ratingId = useId()

  return (
    <fieldset className="star-rating" disabled={readOnly}>
      <legend>{label}</legend>
      <div className="star-rating__options">
        {[1, 2, 3, 4, 5].map((rating) => {
          const inputId = `${ratingId}-${rating}`
          const selected = value === rating

          return (
            <span className="star-rating__option" key={rating}>
              <input
                className="star-rating__input"
                id={inputId}
                type="radio"
                name={ratingId}
                value={rating}
                checked={selected}
                onChange={() => onChange?.(rating)}
              />
              <label
                className={`star-rating__star${rating <= value ? ' star-rating__star--filled' : ''}`}
                htmlFor={inputId}
                title={`${rating} de 5 estrellas`}
              >
                <span aria-hidden="true">★</span>
                <span className="sr-only">{rating} de 5 estrellas</span>
              </label>
            </span>
          )
        })}
      </div>
      <span className="star-rating__value">
        {value ? `${value} de 5 estrellas` : 'Sin calificación'}
      </span>
    </fieldset>
  )
}

export default StarRating
