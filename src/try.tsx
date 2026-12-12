// A self-contained preview of the chamber and live ringing, scaled to fit any window.
import { render } from 'preact';
import { NotebookChamber } from './design/notebook';
import './design/design.css';

const fit = document.getElementById('fit')!;
const size = () => {
  const k = Math.min(innerWidth / 1180, innerHeight / 820);
  fit.style.transform = `scale(${k}) translate(-50%, -50%)`;
};
addEventListener('resize', size);
size();
render(<NotebookChamber />, document.getElementById('app')!);
