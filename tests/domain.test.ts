import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moveCard,dateIsValid,apiUrl} from '../src/domain.ts';
import {emptyBoard} from '../src/types.ts';
test('moves a card without mutating the source board',()=>{
 const board=emptyBoard();
 board.todo.push({id:'card',title:'Issue',created_by:'User'});
 const next=moveCard(board,'todo','done','card');
 assert.equal(board.todo.length,1);
 assert.equal(next.todo.length,0);
 assert.equal(next.done[0]?.id,'card');
 assert.equal(moveCard(board,'todo','todo','card'),board);
});
test('valid calendar dates only',()=>{
 assert.equal(dateIsValid('2024-02-29'),true);
 assert.equal(dateIsValid('2025-02-29'),false);
 assert.equal(dateIsValid('2026-13-01'),false);
});
test('API path stays on the Zero API origin',()=>{
 const origin='https://zero.ravexcode.com';
 assert.equal(apiUrl(origin,'/api/users/me'),origin+'/api/users/me');
 for(const path of ['//other.com/api','/api/../login','/api/\\foo','https://other.com/api']) assert.throws(()=>apiUrl(origin,path));
});
