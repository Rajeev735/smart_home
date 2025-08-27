
import mongoose from "mongoose"

const deviceSchema=new mongoose.Schema({

  deviceName:{type:String,required:true},
  deviceId:{type:String,required:true},
   status: { type: Boolean, default: false },
})
const roomSchema=new mongoose.Schema({

  roomName:{type:String,required:true,unique:true},
  roomId:{type:String,unique:true},
  devices: { type: [deviceSchema], default: [] },


})

const Room = mongoose.model('Room',roomSchema)
export default Room;
