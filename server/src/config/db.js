import mongoose from "mongoose";

const connect = async () => {
    try {
        const connectionInstance = await mongoose.connect(process.env.MONGODB_URI)
        console.log(`mongoDB connected : ${mongoose.Connection.host}`)
    } catch (error) {
        console.error("Error in conneting to database", error)
        process.exit(1)
    }
}
export {connect}
