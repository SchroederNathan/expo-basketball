/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseYmd } from '@/domain/dates';
import { isGameId, isPlayerId, isTeamId } from '@/domain/ids';
import {
  detailEntryFromHref,
  detailEntryFromPath,
  detailHistory,
  detailHref,
  detailKey,
  detailParams,
  gameHref,
  parseGameParams,
  parsePlayerParams,
  parseScoresParams,
  parseTeamParams,
  playerHref,
  scoresHref,
  teamHref,
} from './hrefs';

test('unfolding carries the focused tab’s detail history and ignores preloaded routes', () => {
  const routes = [
    { name: 'index' },
    { name: 'game/[gameId]', params: { gameId: '401909861', league: 'nba' } },
    { name: 'team/[teamId]', params: { teamId: '28', league: 'nba' } },
    { name: 'player/[playerId]', params: { playerId: '4277905', league: 'nba' } },
  ];
  const state = { index: 0, routes: [
    { name: '(scores)', state: { index: 2, routes } },
    { name: '(players)', state: { index: 3, routes } },
  ] };
  const team = parseTeamParams({ teamId: '28', league: 'nba' });
  const game = parseGameParams({ gameId: '401909861', league: 'nba' });
  assert.ok(team && game);
  const selected = { kind: 'team', ref: team } as const;
  assert.deepEqual(detailHistory(state, selected), [{ kind: 'game', ref: game }, selected]);
  const link = { kind: 'game', ref: game } as const;
  assert.deepEqual(detailHistory(state, link), [link]);
  assert.deepEqual(detailHistory(undefined, selected), [selected]);
});

function paramsOf(href: unknown): Record<string, string> {
  assert.ok(typeof href === 'object' && href !== null && 'params' in href);
  const { params } = href;
  assert.ok(typeof params === 'object' && params !== null);
  return Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)]));
}

test('entity links carry their league and parse back to the same ref', () => {
  const gameId = '401909861';
  const teamId = '239';
  const playerId = '4277905';
  assert.ok(isGameId(gameId) && isTeamId(teamId) && isPlayerId(playerId));
  const game = { league: 'wnba', id: gameId } as const;
  const team = { league: 'mens-college-basketball', id: teamId } as const;
  const player = { league: 'nba', id: playerId } as const;
  assert.deepEqual(parseGameParams(paramsOf(gameHref(game))), game);
  assert.deepEqual(parseTeamParams(paramsOf(teamHref(team))), team);
  assert.deepEqual(parsePlayerParams(paramsOf(playerHref(player))), player);
});

test('an entity link without a supported league never falls back to another league', () => {
  assert.equal(parseGameParams({ gameId: '401909861' }), null);
  assert.equal(parseGameParams({ gameId: '401909861', league: 'nhl' }), null);
  assert.equal(parseTeamParams({ teamId: '13', league: ['nba', 'wnba'] }), null);
  assert.equal(parsePlayerParams({ playerId: '../secrets', league: 'nba' }), null);
  assert.deepEqual(parseTeamParams({ teamId: ['lal'], league: ['nba'] }), { league: 'nba', id: 'lal' });
});

test('scores links carry the league and an optional calendar date', () => {
  const date = parseYmd('20261020');
  assert.ok(date);
  assert.deepEqual(paramsOf(scoresHref({ league: 'wnba', date: null })), { league: 'wnba' });
  const withDate = paramsOf(scoresHref({ league: 'nba', date }));
  assert.deepEqual(withDate, { league: 'nba', date: '20261020' });
  assert.deepEqual(parseScoresParams(withDate), { league: 'nba', date: '20261020' });
  assert.deepEqual(parseScoresParams({ date: '20261332', league: 'xfl' }), { league: null, date: null });
});

test('detail entries round-trip through hrefs and resolved paths', () => {
  const gameId = '401909861';
  const teamId = '239';
  const playerId = '4277905';
  assert.ok(isGameId(gameId) && isTeamId(teamId) && isPlayerId(playerId));
  const entries = [
    { kind: 'game', ref: { league: 'nba', id: gameId } },
    { kind: 'team', ref: { league: 'wnba', id: teamId } },
    { kind: 'player', ref: { league: 'nba', id: playerId } },
  ] as const;
  for (const entry of entries) {
    assert.deepEqual(detailEntryFromHref(detailHref(entry)), entry);
    assert.deepEqual(detailEntryFromPath(`/${entry.kind}/${entry.ref.id}`, { league: entry.ref.league }), entry);
    assert.deepEqual(paramsOf(detailHref(entry)), detailParams(entry));
  }
  assert.equal(detailKey(entries[0]), `game:nba:${gameId}`);
  assert.equal(detailEntryFromPath(`/game/${gameId}`, {}), null);
  assert.equal(detailEntryFromPath('/notifications', { league: 'nba' }), null);
  assert.equal(detailEntryFromHref(scoresHref({ league: 'nba', date: null })), null);
});
