#PayUp App

event = input("What event are you calculating costs for? ")

cost = input("How much was the cost?" )

service_charges = input("How much were the service charges?" )

group_size = input("How many people were in your group?" )

grand_total = int(cost) + int(service_charges)

total_per_person = grand_total / int(group_size)


print("Welcome to PayUp")
print( )
print(f"Here's the breakdown for {event}:" )
print()
print(f"Cost: ${cost}")
print(f"Service charges: ${service_charges}" )
print(f"Group Size: {group_size}" )
print(f"Grand total: ${grand_total}" )
print()
print(f"Total per person: ${total_per_person}" )
