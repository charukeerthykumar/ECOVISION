import React from 'react';

export function EcoVisionLogo({ size = 38, showText = true, light = false }) {
  return (
    <div className="ev-logo">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="EcoVision Logo"
      >
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="12"
          fill={light ? '#FFFFFF' : '#064E3B'}
        />
        {/* AI Computer Vision Reticle Corners */}
        <path
          d="M11 17V13C11 11.8954 11.8954 11 13 11H17"
          stroke="#34D399"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M31 11H35C36.1046 11 37 11.8954 37 13V17"
          stroke="#34D399"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M11 31V35C11 36.1046 11.8954 37 13 37H17"
          stroke="#34D399"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M37 31V35C37 36.1046 36.1046 37 35 37H31"
          stroke="#34D399"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Leaf + Vision Core */}
        <path
          d="M31.5 16.5C23.5 16.5 17.5 21 17.5 29C17.5 29.8 17.6 30.5 17.7 31.2C25.2 31 31.5 25.5 31.5 16.5Z"
          fill="#10B981"
        />
        <path
          d="M17.7 31.2C20.5 27.5 24 24.5 28.5 21.5"
          stroke="#ECFDF5"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="25" cy="24" r="2.2" fill="#FFFFFF" />
      </svg>
      {showText && (
        <div className="ev-logo-text">
          <span className={`ev-logo-title ${light ? 'light' : ''}`}>EcoVision</span>
          <span className={`ev-logo-sub ${light ? 'light' : ''}`}>Smart Waste AI</span>
        </div>
      )}
    </div>
  );
}
