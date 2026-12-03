import { startStdio } from './stdio';

const handle = startStdio(process.env);
process.on('SIGINT', () => {
  void handle.close();
});
