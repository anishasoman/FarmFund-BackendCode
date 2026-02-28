const mongoose = require('mongoose')
mongoose.connect(process.env.DBconnectionString).then(res=>{
    console.log("Mongodb connectd...");
})
.catch(err=>{
    console.log("mongodb connection error "+err);
    
})