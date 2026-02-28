require('dotenv').config()

const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
const route = require('./router/route.js');
const farmConnectServer = express()

farmConnectServer.use(cors())
farmConnectServer.use(express.json())
farmConnectServer.use(route)
// farmConnectServer.use('/uploads',express.static('./uploads'))
farmConnectServer.get('/', (req, res) => {
  res.send("Welcome to farmconnect server")
})

const PORT = process.env.PORT || 3000

mongoose
  .connect(process.env.DBconnectionString)
  .then(() => {
    console.log("MongoDB connected...")
    farmConnectServer.listen(PORT, () => {
      console.log(`farmConnect server running on port ${PORT}`)
    })
  })
  .catch(err => {
    console.error("MongoDB connection error:", err)
  })
