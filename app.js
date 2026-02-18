const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')
const app = express()
app.use(express.json())
const dbpath = path.join(__dirname, 'covid19India.db')
let db = null
const initdb = async () => {
  try {
    db = await open({
      filename: dbpath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server is running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`Error DB ${e.message}`)
    process.exit(1)
  }
}
initdb()

app.get('/states/', async (request, response) => {
  const dbquery = `
        SELECT * FROM state
    `
  const stateArray = await db.all(dbquery)
  response.send(
    stateArray.map(x => ({
      stateId: x.state_id,
      stateName: x.state_name,
      population: x.population,
    })),
  )
})

app.get('/states/:stateId/', async (request, response) => {
  const {stateId} = request.params
  const dbquery = `
    SELECT * FROM state WHERE ${stateId} = state_id
    `
  const obj = await db.get(dbquery)
  response.send({
    stateId: obj.state_id,
    stateName: obj.state_name,
    population: obj.population,
  })
})

app.get('/districts/:districtId/', async (request, response) => {
  const {districtId} = request.params
  const dbquery = `
    SELECT * FROM district WHERE district_id = ${districtId} 
    `
  const obj = await db.get(dbquery)
  response.send({
    districtId: obj.district_id,
    districtName: obj.district_name,
    stateId: obj.state_id,
    cases: obj.cases,
    cured: obj.cured,
    active: obj.active,
    deaths: obj.deaths,
  })
})

app.post('/districts/', async (request, response) => {
  const {districtName, stateId, cases, cured, active, deaths} = request.body
  const dbquery = `
        INSERT INTO district (district_name , state_id , cases , cured , active , deaths) 
        VALUES
        ('${districtName}', ${stateId}, ${cases}, ${cured}, ${active}, ${deaths})
        `
  const obj = await db.get(dbquery)
  response.send('District Successfully Added')
})

app.delete('/districts/:districtId/', async (request, response) => {
  const {districtId} = request.params
  const dbquery = `
    DELETE FROM district WHERE district_id = ${districtId}
    `
  await db.run(dbquery)
  response.send('District Removed')
})

app.get('/states/:stateId/stats/', async (request, response) => {
  const {stateId} = request.params
  const getStateStatsQuery = `
      SELECT 
        SUM(cases), 
        SUM(cured), 
        SUM(active), 
        SUM(deaths) 
      FROM district 
      WHERE state_id = ${stateId}
    `
  const stats = await db.get(getStateStatsQuery)

  response.send({
    totalCases: stats['SUM(cases)'],
    totalCured: stats['SUM(cured)'],
    totalActive: stats['SUM(active)'],
    totalDeaths: stats['SUM(deaths)'],
  })
})

app.put('/districts/:districtId/', async (request, response) => {
  const {districtId} = request.params
  const {districtName, stateId, cases, cured, active, deaths} = request.body
  const dbquery = `
      UPDATE district 
      SET district_name = '${districtName}', state_id = ${stateId}, cases = ${cases}, cured = ${cured}, active = ${active}, deaths = ${deaths} 
      WHERE district_id = ${districtId};
    `
  await db.run(dbquery)
  response.send('District Details Updated')
})

app.get('/districts/:districtId/details/', async (request, response) => {
  const {districtId} = request.params
  const dbQuery = `
      SELECT state.state_name 
      FROM district 
      JOIN state ON district.state_id = state.state_id 
      WHERE district.district_id = ${districtId}
    `
  const state = await db.get(dbQuery)
  response.send({stateName: state.state_name})
})

module.exports = app
