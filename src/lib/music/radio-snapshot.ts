import chunk0 from './radio-snapshot-0.json';
import chunk1 from './radio-snapshot-1.json';
import chunk2 from './radio-snapshot-2.json';
import chunk3 from './radio-snapshot-3.json';
import chunk4 from './radio-snapshot-4.json';
import chunk5 from './radio-snapshot-5.json';

type Row = [string,string,string,string,string,string,string,string,string,string];
const rows = [...chunk0, ...chunk1, ...chunk2, ...chunk3, ...chunk4, ...chunk5] as Row[];
export default rows;
