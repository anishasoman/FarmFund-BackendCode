const jwt= require ('jsonwebtoken')
const jwtMiddleware = (req,res,next) =>{
    console.log("inside jwt middleware");
    console.log(req.headers.authorization.slice(7));
    try{
        const token = req.headers.authorization.slice(7)
        const jwtVerification = jwt.verify(token,process.env.jwtkey)
        console.log(jwtVerification);//{ userMail: 'anil@gmail.com', role: 'BookStore User', iat: 1766402606 }

        req.payload = jwtVerification.userMail
    }
catch(err){
    res.status(402).json("Authentication error "+err)
}

next()
}
module.exports = jwtMiddleware