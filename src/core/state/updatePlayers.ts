import { TPlayer } from 'squad-rcon';
import { EVENTS } from '../../constants';
import { getServersState } from '../../serversState';
import { requestState } from './request-state';

export const updatePlayers = async (id: number) => {
  const state = getServersState(id);
  const { coreListener, logger } = state;

  logger.log('Updating players');

  return requestState<TPlayer[]>(state, EVENTS.LIST_PLAYERS, (data) => {
    const previous = new Map(state.players?.map((p) => [p.steamID, p]));
    state.players = data.map((player) => {
      const playerFound = previous.get(player.steamID);

      if (playerFound) {
        if (player.teamID !== playerFound.teamID)
          coreListener.emit(EVENTS.PLAYER_TEAM_CHANGED, {
            player: player,
            oldTeamID: playerFound.teamID,
            newTeamID: player.teamID,
          });
        if (player.squadID !== playerFound.squadID)
          coreListener.emit(EVENTS.PLAYER_SQUAD_CHANGED, {
            player: player,
            oldSquadID: playerFound.squadID,
            newSquadID: player.squadID,
          });

        if (player.role !== playerFound.role)
          coreListener.emit(EVENTS.PLAYER_ROLE_CHANGED, {
            player: player,
            oldRole: playerFound.role,
            newRole: player.role,
            isLeader: player.isLeader,
          });

        if (player.isLeader !== playerFound.isLeader) {
          coreListener.emit(EVENTS.PLAYER_LEADER_CHANGED, {
            player: player,
            oldRole: playerFound.role,
            newRole: player.role,
            isLeader: player.isLeader,
          });
        }

        return {
          ...playerFound,
          ...player,
        };
      }

      return player;
    });

    coreListener.emit(EVENTS.UPDATED_PLAYERS, state.players);

    logger.log('Updated players');
  });
};
