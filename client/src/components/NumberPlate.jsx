const SIZES = {
  normal: 'whitespace-nowrap border-[1.5px] px-1.5 text-[0.9375rem] leading-6',
  // May take two lines: a long number does not fit the width of a phone.
  large: 'border-2 px-3 text-3xl leading-11',
};

// A registration number, always drawn as the plate on the vehicle.
export function NumberPlate({ number, size = 'normal' }) {
  return (
    <span
      className={`inline-block rounded border-ink bg-paper font-condensed font-semibold tracking-wide [word-spacing:0.08em]
        text-ink ${SIZES[size]}`}
    >
      {number}
    </span>
  );
}
