import { useState, useEffect } from 'react';
import { useParams,useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Container, Row, Card, Badge, Button} from 'react-bootstrap';
import { tagLabels, shiftPatternLabel, lookingForLabel } from '../utils/labelcleaner';

type Housemate = {
  id: number;
  user_id: number;
  username: string;
  age: number;
  occupation: string;
  gender: string;
  location_preferred: string;
  bio: string;
  interests: string;
  looking_for: string;
  budget_min: string;
  budget_max: string;
  minimum_term_months: number;
  maximum_term_months: number;
  move_in_date: string;
  shift_pattern: string;
  has_car: boolean;
  has_pets: boolean;
  tags: string[];
  
};

const HousemateDetail = () => {
const { id } = useParams();
  const navigate = useNavigate();
  const [Housemate, setHousemate] = useState<Housemate| null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    axios
      .get<{ status: string; data: Housemate }>(`/api/housemates/${id}`)
      .then((res) => setHousemate(res.data.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);   

  if (loading) return <Container ><h1>Loading</h1></Container>;
  if (error) return <Container>{error}</Container>;
 if (!Housemate) return <Container>No Housemate Found</Container>;

  return (
     <Container>
      <Row >
    <Card className="h-100 p-2">
  <Card.Body>
      <Button href='/Housemates' className="m-2" variant="primary" size="sm"> Back to Housemate</Button>
    <Card.Title className="text-center"><h3><strong>{Housemate.username}, {Housemate.age ?? ' '}</strong></h3></Card.Title>

            

            <h4><strong>About me</strong></h4>
            <h5 className=''>{Housemate.bio}
              <br />
              Looking to move in {new Date(Housemate.move_in_date).toLocaleDateString('en-GB')}<br />
              My budget is £{Housemate.budget_min} – £{Housemate.budget_max} per month  <br />
              I am a {Housemate.occupation} with a shift pattern of {shiftPatternLabel(Housemate.shift_pattern)}
              <br />
              {Housemate.gender} {lookingForLabel(Housemate.looking_for).toLowerCase()} {lookingForLabel(Housemate.looking_for)}
{Housemate.location_preferred ? ` in ${Housemate.location_preferred}` : ''}  <br />
              Looking to stay between {Housemate.minimum_term_months} – {Housemate.maximum_term_months} months  <br />
              My interests include {Housemate.interests || '—'}  <br />
              {Housemate.has_car ? 'I own a car' : 'I do not have a car'}  <br />
                {Housemate.has_pets ? 'I have pets' : 'I do not have pets'}</h5><br/>

<h4><strong>Lifestyle</strong></h4>
<div>
  {Housemate.tags.map((tag) => (
    <Badge key={tag} bg="primary" className="me-1">{tagLabels(tag)}</Badge>
  ))}
</div>
   
  <Button className='mt-2' onClick={async () => {
              try {
                const res = await axios.post('/api/chats', {
                  invite_user_ids: [Housemate.user_id], 
                  profile_id: Housemate.id,
                  chat_name: `Chatting with ${Housemate.username}`,});
                const newChatId = res.data.data.id;
                navigate(`/chats/${newChatId}`);
              } catch (err) {
                console.error('Failed to create chat:', err);}
            }}
          >
            Ask me a question
          </Button><br />
  </Card.Body>
 
</Card>
   
</Row>
</Container>
  )}


export default HousemateDetail;