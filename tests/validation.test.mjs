import test from 'node:test'
import assert from 'node:assert/strict'
import {noteFields,readJson,browserKey} from '../server/validation.ts'

test('guestbook accepts plain multilingual names and trims input',()=>{
 assert.deepEqual(noteFields({name:'  José ', message:' नमस्ते दुनिया '}),{name:'José', message:'नमस्ते दुनिया'})
})
test('limits, plain text, honeypot and email rules',()=>{
 for(const message of ['A',' ',null,{},'Hi @test','<div>','https://example.com','x'.repeat(301),'Good\u0000day'])assert.equal(noteFields({name:'Sam',message}),null)
 for(const name of ['<name>',' ','N'.repeat(41),0])assert.equal(noteFields({name,message:'Hey there'}),null)
 assert.equal(noteFields({name:'Sam',message:'Hey there',website:'abuse'}),null)
})
test('JSON request shape and bounded stream',async()=>{
 const json=body=>new Request('http://localhost',{method:'POST',headers:{'content-type':'application/json'},body})
 for(const body of ['{','null','[]','"bad"',JSON.stringify({pad:'0'.repeat(4100)})])assert.equal(await readJson(json(body)),null)
 assert.deepEqual(await readJson(json('{"name":"A"}')),{name:'A'})
 assert.equal(browserKey('hello'),false)
 assert.equal(browserKey(crypto.randomUUID()),true)
})
