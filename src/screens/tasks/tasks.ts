/** Task definitions, progress derivation, and reward helpers consumed by TasksScreen. */

export type Task = {
  id: string;
  title: string;
  progress: number;
  target: number;
  completed: boolean;
};
