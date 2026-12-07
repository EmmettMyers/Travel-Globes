import { Category } from '../../data/globes';
import { LANDMARK_PATH, STATE_PATH } from './mapConfig';

export function UsSilhouetteIcon() {
  return (
    <svg
      width="20"
      height="13"
      viewBox="0 0 32 19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.2 2.2L4.4 2.2L4.8 1.8L16.5 2.2L17.0 1.7L17.6 2.3L19.4 2.8L20.3 3.9L21.5 3.7L21.9 4.8L23.7 4.4L25.1 3.7L27.0 3.2L28.2 1.3L29.4 1.5L30.3 3.4L28.8 4.5L29.2 5.2L27.8 5.9L27.4 6.8L26.8 7.6L27.2 8.8L25.8 10.6L24.8 12.1L26.2 15.8L25.6 16.8L24.8 16.0L23.8 13.4L22.6 13.0L20.8 13.2L20.2 14.2L18.6 13.8L16.8 14.4L15.8 16.0L15.9 17.5L14.8 17.3L13.4 15.0L12.4 15.0L11.0 13.5L8.4 13.4L5.2 12.2L3.8 10.8L2.6 8.2L1.9 5.6L2.4 3.6Z" />
    </svg>
  );
}

export function LegendCategoryGlyph({ category }: { category: Category }) {
  return (
    <svg
      className="legend-shape-icon"
      viewBox="9.5 6.5 13 13"
      fill="none"
      aria-hidden="true"
    >
      {category === 'Landmark' && (
        <path d={LANDMARK_PATH} fill="currentColor" />
      )}
      {category === 'State' && (
        <path
          d={STATE_PATH}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {category === 'Country' && (
        <>
          <circle
            cx="16"
            cy="13"
            r="4.3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <ellipse
            cx="16"
            cy="13"
            rx="2.1"
            ry="4.3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <line
            x1="11.8"
            y1="13"
            x2="20.2"
            y2="13"
            stroke="currentColor"
            strokeWidth="1.3"
          />
        </>
      )}
      {category === 'City' && (
        <circle cx="16" cy="13" r="3.4" fill="currentColor" />
      )}
    </svg>
  );
}
