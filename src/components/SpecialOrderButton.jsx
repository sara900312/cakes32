import React from 'react';
import './SpecialOrderButton.css';

const SpecialOrderButton = ({ onClick, children = '🎂 طلب خاص' }) => {
  return (
    <button
      onClick={onClick}
      className="special-order-button"
      aria-label="طلب خاص"
    >
      <span className="special-order-button-text">
        {children}
      </span>
    </button>
  );
};

export default SpecialOrderButton;
