import { TServerInfo } from 'squad-rcon';
import { EVENTS } from '../../constants';
import { getServersState } from '../../serversState';
import { requestState } from './request-state';

export const updateServerInfo = async (id: number) => {
  const state = getServersState(id);
  const { logger } = state;

  logger.log('Updating serverinfo');

  return requestState<TServerInfo>(state, EVENTS.SHOW_SERVER_INFO, (data) => {
    state.serverInfo = data;
    logger.log('Updated serverinfo');
  });
};
