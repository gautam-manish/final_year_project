const SIZES = {
  normal: 'border-[1.5px] px-1.5 text-[0.9375rem] leading-6',
  large: 'border-2 px-3 text-3xl leading-11',
};

// A registration number, always drawn as the plate on the vehicle.
export function NumberPlate({ number, size = 'normal' }) {
  return (
    <span
      className={`inline-block rounded border-ink bg-paper font-condensed font-semibold tracking-wide [word-spacing:0.08em]
        whitespace-nowrap text-ink ${SIZES[size]}`}
    >
      {number}
    </span>
  );
}
