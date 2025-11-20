import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm'

@Entity()
export class Employee {
  @PrimaryGeneratedColumn()
  id: number

  @Column()
  name: string

  @Column({ unique: true })
  employeeId: string // Employee ID, e.g., payroll number

  @Column({ default: true })
  isActive: boolean
}
