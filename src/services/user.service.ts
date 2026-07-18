import { User } from "../../generated/prisma/client";
import { Role } from "../../generated/prisma/enums";
import {prisma} from "../lib/prisma";


export class UserService{

 async createUser(data : {
    name:string,
    email:string,
    password:string,
    role?: Role
 }) {
        
    return prisma.user.create({
        data:{
            name:data.name,
            email:data.email,
            password:data.password,
            role:data.role ? data.role : "USER"
        }
    });
    }

    async deleteUser(id : string){

        return prisma.user.delete({
            where:{id}
        });
    }
    async updateUser(id : string,data:Partial<User>){
    return prisma.user.update({
        where:{
            id:data.id  
        },
        data
    })
 }

 async getAllUsers(){
    return prisma.user.findMany({ where: { role: Role.USER } });
 }
}