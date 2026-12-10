#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* =========================================================
   SMARTBUS
   BUS RESERVATION MANAGEMENT SYSTEM
   PHASE 1 - DATA STRUCTURES IMPLEMENTATION

   Linked List  -> Reservation Records
   Queue        -> Priority Waiting List
   Stack        -> Reservation History

   Additional Features:
   - Seat Validation
   - Fare Calculation
   - Payment
   - Ticket Confirmation
   - Priority Waiting List
   - Alternative Bus Arrangement
   ========================================================= */


/* =========================================================
   PASSENGER REGISTRATION
   ========================================================= */

struct User
{
    char name[50];
    char phone[20];
    char username[30];
    char password[30];
};

struct User registeredUser;
int isRegistered = 0;


/* Register Passenger */

void registerPassenger()
{
    printf("\n============================================\n");
    printf("           SMARTBUS REGISTRATION\n");
    printf("============================================\n");

    printf("Enter Passenger Name : ");
    scanf(" %[^\n]", registeredUser.name);

    printf("Enter Phone Number   : ");
    scanf(" %19s", registeredUser.phone);

    printf("Create Username      : ");
    scanf(" %29s", registeredUser.username);

    printf("Create Password      : ");
    scanf(" %29s", registeredUser.password);

    isRegistered = 1;

    printf("\n============================================\n");
    printf("       REGISTRATION SUCCESSFUL!\n");
    printf("============================================\n");
    printf("Welcome, %s!\n", registeredUser.name);
}


/* Login */

int loginPassenger()
{
    char username[30];
    char password[30];

    if (isRegistered == 0)
    {
        printf("\nPlease register first!\n");
        return 0;
    }

    printf("\n============================================\n");
    printf("              SMARTBUS LOGIN\n");
    printf("============================================\n");

    printf("Enter Username : ");
    scanf(" %29s", username);

    printf("Enter Password : ");
    scanf(" %29s", password);

    if (strcmp(username, registeredUser.username) == 0 &&
        strcmp(password, registeredUser.password) == 0)
    {
        printf("\nLogin successful!\n");
        printf("Welcome back, %s!\n", registeredUser.name);
        return 1;
    }
    else
    {
        printf("\nInvalid username or password!\n");
        return 0;
    }
}


/* =========================================================
   STACK
   Used for reservation history
   ========================================================= */

struct History
{
    char action[150];
    struct History *next;
};

struct History *top = NULL;


/* Push History */

void pushHistory(char action[])
{
    struct History *newHistory;

    newHistory = (struct History *)malloc(sizeof(struct History));

    if (newHistory == NULL)
    {
        printf("\nMemory allocation failed!\n");
        return;
    }

    strcpy(newHistory->action, action);

    newHistory->next = top;
    top = newHistory;
}


/* Pop History */

void removeHistory()
{
    struct History *temp;

    if (top == NULL)
    {
        printf("\nHistory stack is empty.\n");
        return;
    }

    temp = top;

    printf("\nRemoved latest history: %s\n",
           temp->action);

    top = top->next;

    free(temp);
}


/* Display Stack */

void displayHistory()
{
    struct History *temp;

    if (top == NULL)
    {
        printf("\nNo reservation history available.\n");
        return;
    }

    temp = top;

    printf("\n============================================\n");
    printf("       SMARTBUS RESERVATION HISTORY\n");
    printf("============================================\n");

    while (temp != NULL)
    {
        printf("\n%s", temp->action);
        printf("\n--------------------------------------------");

        temp = temp->next;
    }

    printf("\n");
}


/* =========================================================
   LINKED LIST
   Used for storing reservation records
   ========================================================= */

struct Reservation
{
    int bookingID;

    char passengerName[50];
    char phone[20];

    char source[50];
    char destination[50];
    char journeyDate[20];

    int seatNumber;

    float distance;
    float fare;

    char paymentMethod[20];
    char paymentStatus[20];
    char bookingStatus[20];

    struct Reservation *next;
};

struct Reservation *reservationHead = NULL;


/* =========================================================
   CHECK BOOKING ID
   ========================================================= */

int bookingIDExists(int bookingID)
{
    struct Reservation *temp;

    temp = reservationHead;

    while (temp != NULL)
    {
        if (temp->bookingID == bookingID)
        {
            return 1;
        }

        temp = temp->next;
    }

    return 0;
}


/* =========================================================
   CHECK SEAT
   ========================================================= */

int seatExists(int seatNumber)
{
    struct Reservation *temp;

    temp = reservationHead;

    while (temp != NULL)
    {
        if (temp->seatNumber == seatNumber &&
            strcmp(temp->bookingStatus, "CONFIRMED") == 0)
        {
            return 1;
        }

        temp = temp->next;
    }

    return 0;
}


/* =========================================================
   FARE CALCULATION
   ========================================================= */

float calculateFare(float distance)
{
    float ratePerKm = 15.0;

    return distance * ratePerKm;
}


/* =========================================================
   PAYMENT
   ========================================================= */

int makePayment(struct Reservation *reservation)
{
    int paymentChoice;

    printf("\n============================================\n");
    printf("              PAYMENT SECTION\n");
    printf("============================================\n");

    printf("Total Fare : Rs. %.2f\n", reservation->fare);

    printf("\nSelect Payment Method:\n");
    printf("1. UPI\n");
    printf("2. Card\n");
    printf("3. Cash\n");

    printf("\nEnter your choice: ");
    scanf("%d", &paymentChoice);

    switch (paymentChoice)
    {
        case 1:
            strcpy(reservation->paymentMethod, "UPI");

            printf("\nEnter UPI ID: ");
            {
                char upi[50];
                scanf(" %49s", upi);
            }

            strcpy(reservation->paymentStatus, "PAID");

            printf("\nUPI payment successful!\n");
            break;

        case 2:
            strcpy(reservation->paymentMethod, "Card");

            printf("\nEnter last 4 digits of card: ");

            {
                char card[10];
                scanf(" %9s", card);
            }

            strcpy(reservation->paymentStatus, "PAID");

            printf("\nCard payment successful!\n");
            break;

        case 3:
            strcpy(reservation->paymentMethod, "Cash");

            strcpy(reservation->paymentStatus, "PAID");

            printf("\nCash payment recorded successfully!\n");
            break;

        default:
            printf("\nInvalid payment method!\n");

            strcpy(reservation->paymentMethod, "None");
            strcpy(reservation->paymentStatus, "FAILED");

            return 0;
    }

    return 1;
}


/* =========================================================
   GENERATE TICKET
   ========================================================= */

void generateTicket(struct Reservation *reservation)
{
    printf("\n\n================================================\n");
    printf("              SMARTBUS TICKET\n");
    printf("================================================\n");

    printf("Booking ID      : %d\n",
           reservation->bookingID);

    printf("Passenger Name  : %s\n",
           reservation->passengerName);

    printf("Phone Number    : %s\n",
           reservation->phone);

    printf("From            : %s\n",
           reservation->source);

    printf("To              : %s\n",
           reservation->destination);

    printf("Journey Date    : %s\n",
           reservation->journeyDate);

    printf("Seat Number     : %d\n",
           reservation->seatNumber);

    printf("Distance        : %.2f km\n",
           reservation->distance);

    printf("Fare            : Rs. %.2f\n",
           reservation->fare);

    printf("Payment Method  : %s\n",
           reservation->paymentMethod);

    printf("Payment Status  : %s\n",
           reservation->paymentStatus);

    printf("Booking Status  : %s\n",
           reservation->bookingStatus);

    printf("================================================\n");
    printf("          HAVE A SAFE JOURNEY!\n");
    printf("================================================\n");
}


/* =========================================================
   ADD RESERVATION
   LINKED LIST
   ========================================================= */

void addReservation()
{
    struct Reservation *newNode;
    struct Reservation *temp;

    char historyMessage[150];

    newNode =
        (struct Reservation *)malloc(sizeof(struct Reservation));

    if (newNode == NULL)
    {
        printf("\nMemory allocation failed!\n");
        return;
    }

    printf("\n============================================\n");
    printf("           ADD BUS RESERVATION\n");
    printf("============================================\n");

    /* Booking ID */

    printf("Enter Booking ID       : ");
    scanf("%d", &newNode->bookingID);

    if (bookingIDExists(newNode->bookingID))
    {
        printf("\nBooking ID already exists!\n");
        free(newNode);
        return;
    }


    /* Passenger */

    printf("Enter Passenger Name   : ");
    scanf(" %[^\n]", newNode->passengerName);

    printf("Enter Phone Number     : ");
    scanf(" %19s", newNode->phone);


    /* Journey */

    printf("Enter Source           : ");
    scanf(" %[^\n]", newNode->source);

    printf("Enter Destination      : ");
    scanf(" %[^\n]", newNode->destination);

    printf("Enter Journey Date     : ");
    scanf(" %19s", newNode->journeyDate);


    /* Distance */

    printf("Enter Travel Distance (km): ");
    scanf("%f", &newNode->distance);

    if (newNode->distance <= 0)
    {
        printf("\nInvalid distance!\n");
        free(newNode);
        return;
    }


    /* Seat */

    printf("Enter Seat Number (1-40): ");
    scanf("%d", &newNode->seatNumber);

    if (newNode->seatNumber < 1 ||
        newNode->seatNumber > 40)
    {
        printf("\nInvalid seat number!\n");
        printf("Please select a seat between 1 and 40.\n");

        free(newNode);
        return;
    }


    /* Check duplicate seat */

    if (seatExists(newNode->seatNumber))
    {
        printf("\nSeat %d is already booked!\n",
               newNode->seatNumber);

        printf("Please choose another seat.\n");

        free(newNode);
        return;
    }


    /* Calculate fare */

    newNode->fare =
        calculateFare(newNode->distance);

    printf("\n============================================\n");
    printf("              FARE DETAILS\n");
    printf("============================================\n");

    printf("Distance      : %.2f km\n",
           newNode->distance);

    printf("Rate per km   : Rs. 15.00\n");

    printf("Total Fare    : Rs. %.2f\n",
           newNode->fare);


    /* Initial status */

    strcpy(newNode->bookingStatus, "PENDING");

    strcpy(newNode->paymentStatus, "NOT PAID");

    strcpy(newNode->paymentMethod, "None");


    /* Payment */

    if (!makePayment(newNode))
    {
        printf("\nPayment failed.\n");
        printf("Reservation was not confirmed.\n");

        free(newNode);
        return;
    }


    /* Confirm booking */

    strcpy(newNode->bookingStatus, "CONFIRMED");

    newNode->next = NULL;


    /* Insert into Linked List */

    if (reservationHead == NULL)
    {
        reservationHead = newNode;
    }
    else
    {
        temp = reservationHead;

        while (temp->next != NULL)
        {
            temp = temp->next;
        }

        temp->next = newNode;
    }


    /* Add automatic history */

    sprintf(historyMessage,
            "Booking %d confirmed for %s - Seat %d",
            newNode->bookingID,
            newNode->passengerName,
            newNode->seatNumber);

    pushHistory(historyMessage);


    printf("\n============================================\n");
    printf("        RESERVATION CONFIRMED!\n");
    printf("============================================\n");

    generateTicket(newNode);
}


/* =========================================================
   DISPLAY RESERVATIONS
   ========================================================= */

void displayReservations()
{
    struct Reservation *temp;

    if (reservationHead == NULL)
    {
        printf("\nNo reservation records found.\n");
        return;
    }

    temp = reservationHead;

    printf("\n====================================================\n");
    printf("             SMARTBUS RESERVATION RECORDS\n");
    printf("====================================================\n");

    while (temp != NULL)
    {
        printf("\nBooking ID      : %d",
               temp->bookingID);

        printf("\nPassenger       : %s",
               temp->passengerName);

        printf("\nPhone           : %s",
               temp->phone);

        printf("\nSource          : %s",
               temp->source);

        printf("\nDestination     : %s",
               temp->destination);

        printf("\nJourney Date    : %s",
               temp->journeyDate);

        printf("\nSeat Number     : %d",
               temp->seatNumber);

        printf("\nDistance        : %.2f km",
               temp->distance);

        printf("\nFare            : Rs. %.2f",
               temp->fare);

        printf("\nPayment Method  : %s",
               temp->paymentMethod);

        printf("\nPayment Status  : %s",
               temp->paymentStatus);

        printf("\nBooking Status  : %s",
               temp->bookingStatus);

        printf("\n----------------------------------------------------");

        temp = temp->next;
    }

    printf("\n");
}


/* =========================================================
   SEARCH RESERVATION
   ========================================================= */

void searchReservation()
{
    struct Reservation *temp;

    int bookingID;

    if (reservationHead == NULL)
    {
        printf("\nNo reservation records available.\n");
        return;
    }

    printf("\nEnter Booking ID to search: ");
    scanf("%d", &bookingID);

    temp = reservationHead;

    while (temp != NULL)
    {
        if (temp->bookingID == bookingID)
        {
            printf("\n============================================\n");
            printf("             BOOKING FOUND\n");
            printf("============================================\n");

            printf("Booking ID     : %d\n",
                   temp->bookingID);

            printf("Passenger      : %s\n",
                   temp->passengerName);

            printf("From           : %s\n",
                   temp->source);

            printf("To             : %s\n",
                   temp->destination);

            printf("Journey Date   : %s\n",
                   temp->journeyDate);

            printf("Seat Number    : %d\n",
                   temp->seatNumber);

            printf("Fare           : Rs. %.2f\n",
                   temp->fare);

            printf("Payment        : %s\n",
                   temp->paymentStatus);

            printf("Status         : %s\n",
                   temp->bookingStatus);

            return;
        }

        temp = temp->next;
    }

    printf("\nBooking ID not found.\n");
}


/* =========================================================
   CANCEL RESERVATION
   LINKED LIST + STACK
   ========================================================= */

void cancelReservation()
{
    struct Reservation *temp;
    struct Reservation *previous;

    int bookingID;

    char historyMessage[150];

    if (reservationHead == NULL)
    {
        printf("\nNo reservations available.\n");
        return;
    }

    printf("\nEnter Booking ID to cancel: ");
    scanf("%d", &bookingID);

    temp = reservationHead;
    previous = NULL;


    /* Search booking */

    while (temp != NULL &&
           temp->bookingID != bookingID)
    {
        previous = temp;
        temp = temp->next;
    }


    if (temp == NULL)
    {
        printf("\nBooking ID not found.\n");
        return;
    }


    /* Remove from Linked List */

    if (previous == NULL)
    {
        reservationHead = temp->next;
    }
    else
    {
        previous->next = temp->next;
    }


    /* Add cancellation to Stack */

    sprintf(historyMessage,
            "Booking %d cancelled - Passenger: %s - Seat: %d",
            temp->bookingID,
            temp->passengerName,
            temp->seatNumber);

    pushHistory(historyMessage);


    printf("\n============================================\n");
    printf("        RESERVATION CANCELLED\n");
    printf("============================================\n");

    printf("Booking ID : %d\n",
           temp->bookingID);

    printf("Passenger  : %s\n",
           temp->passengerName);

    printf("Seat       : %d\n",
           temp->seatNumber);

    printf("\nCancellation recorded in history stack.\n");


    free(temp);
}


/* =========================================================
   PRIORITY QUEUE
   Used for passenger waiting list

   Priority:
   1 - Physically Challenged
   2 - Ill Passenger
   3 - Senior Citizen
   4 - Normal Passenger
   ========================================================= */

struct Passenger
{
    char name[50];
    char phone[20];

    int category;

    char categoryName[30];

    struct Passenger *next;
};

struct Passenger *front = NULL;
struct Passenger *rear = NULL;


/* Get Passenger Category Name */

void getCategoryName(int category,
                     char categoryName[])
{
    switch (category)
    {
        case 1:
            strcpy(categoryName,
                   "Physically Challenged");
            break;

        case 2:
            strcpy(categoryName,
                   "Ill Passenger");
            break;

        case 3:
            strcpy(categoryName,
                   "Senior Citizen");
            break;

        case 4:
            strcpy(categoryName,
                   "Normal Passenger");
            break;

        default:
            strcpy(categoryName,
                   "Normal Passenger");
    }
}


/* Add Passenger to Priority Queue */

void addWaitingPassenger()
{
    struct Passenger *newPassenger;
    struct Passenger *temp;

    newPassenger =
        (struct Passenger *)malloc(
            sizeof(struct Passenger));

    if (newPassenger == NULL)
    {
        printf("\nMemory allocation failed!\n");
        return;
    }

    printf("\n============================================\n");
    printf("        ADD TO PRIORITY WAITING LIST\n");
    printf("============================================\n");

    printf("Enter Passenger Name : ");
    scanf(" %[^\n]", newPassenger->name);

    printf("Enter Phone Number   : ");
    scanf(" %19s", newPassenger->phone);

    printf("\nPassenger Category:\n");

    printf("1. Physically Challenged\n");
    printf("2. Ill Passenger\n");
    printf("3. Senior Citizen\n");
    printf("4. Normal Passenger\n");

    printf("\nEnter Category : ");
    scanf("%d", &newPassenger->category);


    if (newPassenger->category < 1 ||
        newPassenger->category > 4)
    {
        printf("\nInvalid category!\n");

        free(newPassenger);
        return;
    }


    getCategoryName(
        newPassenger->category,
        newPassenger->categoryName);


    newPassenger->next = NULL;


    /* Empty Queue */

    if (front == NULL)
    {
        front = rear = newPassenger;
    }


    /* Higher priority than front */

    else if (newPassenger->category <
             front->category)
    {
        newPassenger->next = front;

        front = newPassenger;
    }


    /* Insert according to priority */

    else
    {
        temp = front;

        while (temp->next != NULL &&
               temp->next->category <=
               newPassenger->category)
        {
            temp = temp->next;
        }

        newPassenger->next = temp->next;

        temp->next = newPassenger;

        if (newPassenger->next == NULL)
        {
            rear = newPassenger;
        }
    }


    printf("\nPassenger added to priority waiting list.\n");

    printf("Category : %s\n",
           newPassenger->categoryName);

    printf("Priority : %d\n",
           newPassenger->category);
}


/* Remove Passenger from Priority Queue */

void removeWaitingPassenger()
{
    struct Passenger *temp;

    if (front == NULL)
    {
        printf("\nWaiting list is empty.\n");
        return;
    }

    temp = front;

    printf("\n============================================\n");
    printf("           PASSENGER SERVED\n");
    printf("============================================\n");

    printf("Passenger : %s\n",
           temp->name);

    printf("Category  : %s\n",
           temp->categoryName);

    printf("Priority  : %d\n",
           temp->category);

    front = front->next;

    if (front == NULL)
    {
        rear = NULL;
    }

    free(temp);
}


/* Display Priority Queue */

void displayWaitingList()
{
    struct Passenger *temp;

    if (front == NULL)
    {
        printf("\nWaiting list is empty.\n");
        return;
    }

    temp = front;

    printf("\n================================================\n");
    printf("          SMARTBUS PRIORITY WAITING LIST\n");
    printf("================================================\n");

    while (temp != NULL)
    {
        printf("\nPassenger Name : %s",
               temp->name);

        printf("\nPhone Number   : %s",
               temp->phone);

        printf("\nCategory       : %s",
               temp->categoryName);

        printf("\nPriority       : %d",
               temp->category);

        printf("\n------------------------------------------------");

        temp = temp->next;
    }

    printf("\n");
}


/* =========================================================
   BUS BREAKDOWN
   Alternative Arrangement
   ========================================================= */

void reportBusBreakdown()
{
    char busNumber[30];
    char destination[50];

    printf("\n============================================\n");
    printf("             BUS BREAKDOWN\n");
    printf("============================================\n");

    printf("Enter Bus Number : ");
    scanf(" %29s", busNumber);

    printf("Enter Destination : ");
    scanf(" %[^\n]", destination);

    printf("\nBus %s has been reported as BROKEN DOWN.\n",
           busNumber);

    printf("\nSearching for alternative arrangement...\n");


    printf("\n============================================\n");
    printf("       ALTERNATIVE BUS ARRANGEMENT\n");
    printf("============================================\n");

    printf("Original Bus      : %s\n",
           busNumber);

    printf("Destination       : %s\n",
           destination);

    printf("Alternative Bus   : SMARTBUS-ALT-01\n");

    printf("\nPassengers can continue their journey\n");
    printf("to %s using the alternative bus.\n",
           destination);

    printf("\nAlternative arrangement completed!\n");
}


/* =========================================================
   RESERVATION MENU
   ========================================================= */

void reservationMenu()
{
    int choice;

    do
    {
        printf("\n\n============================================\n");
        printf("              SMARTBUS\n");
        printf("       BUS RESERVATION MANAGEMENT\n");
        printf("============================================\n");


        printf("\n--- LINKED LIST : RESERVATIONS ---");

        printf("\n1. Add Reservation");
        printf("\n2. View Reservations");
        printf("\n3. Search Reservation");
        printf("\n4. Cancel Reservation");


        printf("\n\n--- PRIORITY QUEUE : WAITING LIST ---");

        printf("\n5. Add Passenger to Waiting List");
        printf("\n6. Serve Passenger");
        printf("\n7. View Waiting List");


        printf("\n\n--- STACK : HISTORY ---");

        printf("\n8. Remove Latest History");
        printf("\n9. View History");


        printf("\n\n--- BUS EMERGENCY ---");

        printf("\n10. Report Bus Breakdown");


        printf("\n\n11. Logout");


        printf("\n\nEnter your choice: ");
        scanf("%d", &choice);


        switch (choice)
        {
            case 1:
                addReservation();
                break;


            case 2:
                displayReservations();
                break;


            case 3:
                searchReservation();
                break;


            case 4:
                cancelReservation();
                break;


            case 5:
                addWaitingPassenger();
                break;


            case 6:
                removeWaitingPassenger();
                break;


            case 7:
                displayWaitingList();
                break;


            case 8:
                removeHistory();
                break;


            case 9:
                displayHistory();
                break;


            case 10:
                reportBusBreakdown();
                break;


            case 11:
                printf("\nLogged out successfully.\n");
                break;


            default:
                printf("\nInvalid choice! Please try again.\n");
        }

    } while (choice != 11);
}


/* =========================================================
   MAIN MENU
   ========================================================= */

int main()
{
    int choice;

    do
    {
        printf("\n\n============================================\n");
        printf("              SMARTBUS\n");
        printf("       BUS RESERVATION MANAGEMENT\n");
        printf("============================================\n");

        printf("\n1. Register Passenger");
        printf("\n2. Login");
        printf("\n3. Exit");

        printf("\n\nEnter your choice: ");
        scanf("%d", &choice);


        switch (choice)
        {
            case 1:

                registerPassenger();

                break;


            case 2:

                if (loginPassenger())
                {
                    reservationMenu();
                }

                break;


            case 3:

                printf("\n====================================\n");
                printf(" Thank you for using SmartBus!\n");
                printf("====================================\n");

                break;


            default:

                printf("\nInvalid choice! Please try again.\n");
        }

    } while (choice != 3);


    return 0;
}