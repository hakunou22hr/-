import 'katex/dist/katex.min.css';
import './style.css';
import {setupFilm} from './film.js';

const mode=new URLSearchParams(location.search).get('render');
if(mode)setupFilm(mode==='portrait');
else import('./lesson.js').then(({startLesson})=>startLesson());
