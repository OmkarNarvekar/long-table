// Seats of Power in v2: the same board, and on each card what the talk of the town knows.
import { SeatsScreen } from '../screens/Seats';
import { useOffice } from './office';

export function V2Seats() { return <SeatsScreen extra={useOffice()} />; }
