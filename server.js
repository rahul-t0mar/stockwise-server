import "dotenv/config"
import express from "express"


const app = express()
const PORT = process.env.PORT || 5000;


app.get("/", (req, res) => {
    return res.send("Server is Running")
})


app.listen(PORT, () => {
    console.log(`Server is up and running on the port ${PORT}`)
})