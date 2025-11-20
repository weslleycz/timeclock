import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm'
import { Employee } from './Employee'

export enum PunchType {
  IN = 'IN',
  OUT = 'OUT',
}

@Entity()
export class Punch {
  @PrimaryGeneratedColumn()
  id: number

  @ManyToOne(() => Employee, (employee) => employee.id)
  employee: Employee

  @Column({
    type: 'varchar', // Alterado de 'enum' para 'varchar'
    length: 20, // Adicionado um tamanho para a string
  })
  type: PunchType

  @CreateDateColumn()
  timestamp: Date

  @Column({ type: 'longblob', nullable: true })
  photo: Buffer // Captured photo data
}
