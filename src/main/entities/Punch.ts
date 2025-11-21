import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import { Employee } from './Employee'

export enum PunchType {
  IN = 'IN',
  OUT = 'OUT'
}

@Entity()
export class Punch {
  @PrimaryGeneratedColumn()
  id: number

  @ManyToOne(() => Employee, (employee) => employee.id)
  employee: Employee

  @Column({
    type: 'varchar',
    length: 20
  })
  type: PunchType

  @CreateDateColumn()
  timestamp: Date

  @Column({
    type: 'blob',
    nullable: true,
    columnDefinition: 'longblob'
  } as any)
  photo: Buffer | null
}
