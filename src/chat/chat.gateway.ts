// import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
// import { ChatService } from './chat.service';
// import { Socket, Server } from 'socket.io';

// interface User {
//   id: string;
//   name: string;
// }
// @WebSocketGateway(4000,{cors:{origin:"http://localhost:4000"}})
// export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
//   constructor(private readonly chatService: ChatService) {

//   }
//   private users: User[] = []
//   handleConnection(client: Socket) {
//     const name = client.handshake.query.name as string;
//     this.users.push({ name, id: client.id })
//     console.log(`new User join with id ${client.id} `)
//     client.broadcast.emit("user-joined", { name, message: `${name} joined the chat. ` })
//     client.broadcast.emit("disconnected",this.users.length)

//   }
//   handleDisconnect(client: Socket) {
//     console.log(`new User  dis join with id ${client.id} `)

//     const obj = this.users.find((u) => u.id === client.id);
//     const index = this.users.findIndex((u) => u.id === client.id);
//     if(index!==-1){
//       this.users.splice(index,1)
//       return true
//     }
//        client.broadcast.emit('disconnected',this.users.length)
//   }
//   @WebSocketServer() server: Server;
//   @SubscribeMessage('conversation')
//   handleEvent(@ConnectedSocket() client: Socket, @MessageBody() message: string) {
//     // client.broadcast.emit("events", data)
//    const obj = this.users.find((u) => u.id === client.id);
//     client.broadcast.emit("conversation",{name:obj?.name,message})
//   }
//   @SubscribeMessage('disconnected')
//   disconnected(@ConnectedSocket() client:Socket){
//     client.broadcast.emit('disconnected',this.users.length)
//   }
// }


import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Socket, Server } from 'socket.io';

interface User {
  id: string;
  name: string;
}

@WebSocketGateway(4000, {
  cors: {
    origin: '*',
  },
})
export class ChatGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private users: User[] = [];

  handleConnection(client: Socket) {
    const name = client.handshake.query.name as string;

    this.users.push({ id: client.id, name });

    console.log(`User connected: ${name}`);

    // ✅ Notify others
    client.broadcast.emit('user-joined', {
      name,
      message: `${name} joined the chat`,
    });

    // ✅ Update online count for ALL users
    this.server.emit('online-count', this.users.length);
  }

  handleDisconnect(client: Socket) {
    const user = this.users.find((u) => u.id === client.id);

    this.users = this.users.filter((u) => u.id !== client.id);

    console.log(`User disconnected: ${user?.name}`);

    // ✅ Notify others
    if (user) {
      client.broadcast.emit('user-left', {
        message: `${user.name} left the chat`,
      });
    }

    // ✅ Update online count for ALL users
    this.server.emit('online-count', this.users.length);
  }

  @SubscribeMessage('conversation')
  handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() message: string,
  ) {
    const user = this.users.find((u) => u.id === client.id);

    client.broadcast.emit('conversation', {
      name: user?.name || 'Unknown',
      message,
    });
  }
}
